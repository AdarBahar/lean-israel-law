"""Index Hebrew words from the same Wikisource source pages as the catalog.

Run after fetch.py --wikisource. JS loads only the relevant buckets on demand.
The catalog position is the posting ID. A manifest binds the index to its rows.
"""
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
from parse import COMMENT, LINK, SECTION, HEADING, parse_section_head

ROOT = Path(__file__).resolve().parents[1]
STRIP = re.compile(r"""["'׳״“”\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7\u200e\u200f\u202a-\u202e\u2066-\u2069]""")
WORD = re.compile('[א-ת]{3,}')
MARKUP = re.compile(r'<[^>]*>|\[https?://\S+')
PREFIXES = 'ובכלמשה'


def bucket(word):
    # Co-locate prefixed forms so the browser needs one request per word.
    while len(word) > 3 and word[0] in PREFIXES:
        word = word[1:]
    h = 0
    for char in word:
        h = (h * 31 + ord(char)) % 256
    return f'{h:02x}'


def occurrences(text):
    section = ''
    for raw in COMMENT.sub('', text).splitlines():
        if raw.startswith(('<שם', '<מאגר', '<סיום', '<פרסום')):
            continue
        if HEADING.match(raw):
            section = ''
        match = SECTION.match(raw)
        if match:
            section, raw = parse_section_head(match[1])
        raw = LINK.sub(lambda m: m[2] if m[2] is not None else m[1], raw)
        for word in WORD.findall(STRIP.sub('', MARKUP.sub(' ', raw))):
            yield word, section or ''


def signature(laws):
    return hashlib.sha256(json.dumps([row[0] for row in laws], ensure_ascii=False).encode()).hexdigest()


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')


def build(laws, out, source=ROOT / 'source/wikisource'):
    manifest = json.loads((source / 'manifest.json').read_text(encoding='utf-8'))
    pages = {page['title'].split(':', 1)[1]: page for page in manifest}
    shards = {f'{i:02x}': {} for i in range(256)}
    revisions = []
    for i, row in enumerate(laws):
        page = pages[row[0]]
        text = (source / 'pages' / f"{page['pageid']}.txt").read_text(encoding='utf-8')
        revisions.append(page['revid'])
        counts, first = Counter(), {}
        for word, section in occurrences(text):
            counts[word] += 1
            first.setdefault(word, section)
        for word, count in counts.items():
            shards[bucket(word)].setdefault(word, []).extend([i, count, first[word]])
    out.mkdir(parents=True, exist_ok=True)
    digests = {}
    for key, terms in shards.items():
        path = out / (key + '.json')
        write(path, terms)
        digests[key] = hashlib.sha256(path.read_bytes()).hexdigest()
    write(out / 'manifest.json', dict(catalog=signature(laws), revisions=revisions, hashes=digests,
          latest=max(p['timestamp'] for p in manifest)[:10],
          source='https://he.wikisource.org/wiki/ויקיטקסט:ספר_החוקים_הפתוח',
          license='https://creativecommons.org/licenses/by-sa/4.0/'))
    print('Indexed', len(laws), 'texts and', sum(map(len, shards.values())), 'word forms')


def validate(laws, out):
    metadata = json.loads((out / 'manifest.json').read_text(encoding='utf-8'))
    if (metadata['catalog'] != signature(laws) or len(metadata['revisions']) != len(laws)
            or set(metadata['hashes']) != {f'{i:02x}' for i in range(256)}):
        raise ValueError('Rebuild the search index for the current catalog')
    for key, expected in metadata['hashes'].items():
        if hashlib.sha256((out / (key + '.json')).read_bytes()).hexdigest() != expected:
            raise ValueError(f'Stale search bucket {key}')


if __name__ == '__main__':
    data = ROOT / 'docs/data'
    laws = json.loads((data / 'laws.json').read_text(encoding='utf-8'))
    build(laws, data / 'search')
    validate(laws, data / 'search')
