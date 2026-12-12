"""Compile the reviewed Git records and check each linked Lean theorem."""
from pathlib import Path
import hashlib
import json
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]


def require(ok, message):
    if not ok:
        raise ValueError(message)


def verify(code, names):
    # Recheck the actual source without relying on cached .olean files.
    commands = ''.join(f'\n#print axioms {name}\n' for name in names)
    result = subprocess.run(['lake', 'env', 'lean', '-DwarningAsError=true', '--stdin'],
                            cwd=ROOT, input=code + commands, text=True,
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    if result.returncode:
        raise ValueError(result.stdout)
    for name in names:
        m = re.search(r"'" + re.escape(name) + r"' (?:does not depend on any axioms|depends on axioms: \[([^\]]*)\])", result.stdout)
        require(m, f'Missing Lean check for {name}: {result.stdout}')
        if m[1]:
            require(set(re.split(r',\s*', m[1])) <= {'propext','Classical.choice','Quot.sound'},
                    f'Unexpected axiom for {name}: {m[1]}')


def compile_law(record, total, code, check=verify):
    require(total > 0 and record['total'] == total, 'Check section count against the corpus')
    require(record['source'].startswith('https://') and record['comparison'].startswith('https://'),
            'Link both sources')
    sections = {}
    names = []
    for item in record['sections']:
        key = item['id']
        require(isinstance(key, str) and key.strip() and key not in sections, 'Duplicate or missing section')
        section = dict(item)
        name = item.get('theorem')
        if name:
            require(re.fullmatch(r'[A-Za-z0-9_.]+', name) and name not in names, 'Bad or reused theorem')
            short = name.split('.')[-1]
            found = re.search(r'^theorem ' + re.escape(short) + r'\b', code, re.M)
            require(found, f'No theorem declaration for {name}')
            section['line'] = code.count('\n', 0, found.start()) + 1
            names.append(name)
        # Bind human decisions to the evidence, edition and actual Lean file.
        payload = [record['id'], record['source'], record['comparison'], record['edition'],
                   item, hashlib.sha256(code.encode()).hexdigest() if name else None]
        section['revision'] = hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()
        section['aiReviewed'] = bool(item.get('comparisonNote') and
                                     record.get('ai', {}).get('edition') == record['edition'] and
                                     record['ai'].get('source') == record['source'] and
                                     record['ai'].get('comparison') == record['comparison'])
        section['accepted'] = []
        sections[key] = section
    require(len(sections) <= total, 'Too many sections')
    if names:
        check(code, names)
    for review in record.get('reviews', []):
        require(review.get('kind') == 'human' and review.get('automated') is False
                and type(review.get('issue')) is int and review['issue'] > 0
                and re.fullmatch(r'[0-9a-f]{64}', review.get('revision', ''))
                and re.fullmatch(r'\d{4}-\d{2}-\d{2}', review.get('date', ''))
                and review.get('evidence', '').strip()
                and review.get('decision') in ('accepted', 'reopen'), 'Invalid human review')
        section = sections[review['section']]
        if review['revision'] != section['revision']:
            continue
        if review['decision'] == 'reopen':
            section['accepted'].clear()
        else:
            section['accepted'].append({'issue': review['issue'], 'credit': review.get('publicCredit', '')})
    return dict(id=record['id'], title=record['title'], edition=record['edition'],
                source=record['source'], comparison=record['comparison'], model=record.get('model'),
                notes=record.get('notes'), total=total, sections=list(sections.values()), ai=record.get('ai', {}).get('name'),
                human=sum(bool(s['accepted']) for s in sections.values()),
                compared=sum(s['aiReviewed'] for s in sections.values()), modeled=len(names))


def progress(laws):
    totals = {(str(row[2]), row[0]): row[3] for row in laws if row[2] and '/' not in row[0]}
    output = {}
    for file in sorted((ROOT / 'blocks/validation').glob('*.json')):
        record = json.loads(file.read_text(encoding='utf-8'))
        key = str(record['id'])
        require(key not in output, 'Duplicate law')
        code = (ROOT / record['model']).read_text(encoding='utf-8') if record.get('model') else ''
        output[key] = compile_law(record, totals[key, record['title']], code)
    return json.dumps(output, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
