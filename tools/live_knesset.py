"""Read-only comparison of sefer-hachukim/laws PRs with their merge bases."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.request import urlopen

from refs import LABEL, SECWORD

ROOT = Path(__file__).resolve().parents[1]
URL = 'https://github.com/sefer-hachukim/laws'
API = 'https://api.github.com/repos/sefer-hachukim/laws/pulls'
SECTION = re.compile(r'^### (' + LABEL + r')\.(?:\s|$)')
# Exclude obvious external targets. Unqualified references are candidates only.
EXTERNAL = re.compile(r'^\s+[לבמ](?:חוק|פקוד|תקנ|צו|כללי|תוספת|נספח|דבר(?:י)? המלך)')
ANAPHORA = re.compile(r'^\s+(?:[בלמ]אות[וה]\s+ה?(?:חוק|פקודה|צו|תקנות)|שב[וה](?![א-ת]))')
SERIES = re.compile(r'^\s*(?:,\s*)?(?:(?:עד|או)\s+|ו\s*[-־–]?\s*|[-־–]\s*)?(?:\d|\()')
INCORPORATED = re.compile(r'[לב](?:חוק|פקודת|תקנות)\s+.*(?:יחולו|בשינויים המחויבים|בשינויים המחוייבים)')
SELF = re.compile(r'^\s+[לבמ](?:חוק זה|פקודה זו|תקנות אלה)\b')
PLURAL = re.compile(r'(?:סעיפים|סעיפי|תקנות|כללים)\s+$')


def body_citations(lines):
    # Only an explicit, singular body label can be treated as a lookup.
    # Preserve skipped targets for audit rather than guessing the referent.
    imported = False
    for line in lines:
        for match in SECWORD.finditer(line):
            tail = line[match.end():]
            prefix = line[match.start():match.start(1)]
            reason = None
            if PLURAL.search(prefix) or SERIES.match(tail):
                reason = 'list or range'
            elif ANAPHORA.match(tail):
                reason = 'indirect target'
            elif EXTERNAL.match(tail) and not SELF.match(tail):
                reason = 'other instrument or schedule'
            elif (imported or INCORPORATED.search(line[:match.start()])) and not SELF.match(tail):
                reason = 'incorporated provision'
            yield match[1], reason
        if line.rstrip().endswith(':') and INCORPORATED.search(line):
            imported = True


RULES = {
    2000198: {'children': ['68'], 'pension': ['1','2','244','247א','248','249']},
    2000193: {'support': ['5','6']},
    2000944: {'tax': ['33א','34','36','36א']},
}


def split_document(doc):
    if not doc.startswith('---\n') or '\n---\n' not in doc[4:]:
        raise ValueError('missing front matter')
    return doc[4:].split('\n---\n', 1)


def field(header, key):
    found = re.findall('^'+re.escape(key)+r':[ \t]*(.*)$', header, re.M)
    if len(found) != 1:
        return None
    return found[0].strip().strip('"\'')


def bill_metadata(doc):
    header, _ = split_document(doc)
    ratio = field(header, 'proposed_applied')
    match = re.fullmatch(r'(\d+)/(\d+)', ratio or '')
    reasons = []
    if not match or int(match[1]) != int(match[2]) or int(match[2]) == 0:
        reasons.append('missing or partial application count')
    if field(header, 'proposed_not_applied') not in ('[]', 'null'):
        reasons.append('unapplied instructions or unknown status')
    if re.search(r'^\s*manual_apply:', header, re.M):
        reasons.append('manual application flagged')
    return dict(applied=ratio if match else None, reasons=reasons)


def snapshot(doc, law_id):
    if doc is None:
        return dict(sections=[], citations=[], duplicates=[], skipped=[]), {}, [], []
    header, body = split_document(doc)
    if field(header, 'israel_law_id') != str(law_id):
        raise ValueError('law ID disagrees with path')
    reasons, outside, sections = [], [], {}
    if field(header, '  status') != 'current':
        reasons.append('source currency unknown or stale')
    if re.search(r'^\s*manual_apply:', header, re.M):
        reasons.append('manual law application flagged')
    current, schedule = None, False
    duplicates = set()
    for line in body.splitlines():
        if not line.strip():
            continue
        if re.match(r'^#{1,4}\s+(?:תוספת|נספח)', line):
            schedule = True
        if line.startswith('#'):
            current = None
            match = SECTION.match(line)
            if match and not schedule:
                current = match[1]
                if current in sections:
                    duplicates.add(current)
                sections.setdefault(current, [])
        if current is None:
            outside.append(line)
        else:
            sections[current].append(line)
    if not sections:
        reasons.append('no numbered sections parsed')
    pairs, skipped = set(), set()
    for site, lines in sections.items():
        for target, reason in body_citations(lines[1:]):
            if reason:
                skipped.add((site, target, reason))
            else:
                pairs.add((site, target))
    data = dict(sections=list(sections), duplicates=sorted(duplicates),
                citations=[list(x) for x in sorted(pairs)], skipped=sorted(skipped))
    return data, sections, outside, reasons


def missing(data):
    labels = set(data['sections'])
    return {(site,target) for site,target in data['citations'] if target not in labels}


def compare_law(law_id, old, new):
    before, prev, unparsed, reasons = snapshot(old, law_id)
    after, curr, other, more = snapshot(new, law_id)
    reasons.extend(more)
    if unparsed != other:
        reasons.append('change outside parsed body')
    changed = [k for k in curr if k in prev and curr[k] != prev[k]]
    added = [k for k in curr if k not in prev]
    removed = [k for k in prev if k not in curr]
    touched = set(changed+added+removed)
    # Existing duplicate labels may be parallel editions. Count existence once,
    # and flag changes in either the duplicates or references involving them.
    duplicates = set(before['duplicates'] + after['duplicates'])
    delta = set(map(tuple, after['citations'])) ^ set(map(tuple, before['citations']))
    if duplicates.intersection(touched) or any(duplicates.intersection(edge) for edge in delta):
        reasons.append('ambiguous changed section or target')
    if not touched:
        reasons.append('no section text change identified')
    if [k for k in curr if k in prev] != [k for k in prev if k in curr]:
        reasons.append('section order changed')
    recheck = []
    record = ROOT / 'blocks/validation' / f'{law_id}.json'
    if record.exists():
        for section in json.loads(record.read_text(encoding='utf-8'))['sections']:
            if section['id'] in touched:
                recheck.append(dict(section=section['id'], theorem=section.get('theorem'),
                                    action='revisit source and human review'))
    for model, labels in RULES.get(law_id, {}).items():
        for label in sorted(touched.intersection(labels)):
            recheck.append(dict(section=label, calculator=model, action='review model assumptions'))
    a, b = missing(before), missing(after)
    return dict(id=law_id, before=before, after=after, changed=changed, added=added,
                removed=removed, new_missing=sorted(b-a), resolved=sorted(a-b),
                recheck=recheck, new_skipped=sorted(set(after['skipped']) - set(before['skipped'])),
                reasons=sorted(set(reasons)))


def compare_pull(number, base, head, paths, read):
    reasons, laws, bills = [], [], []
    for filename in paths:
        bill = re.fullmatch(r'bills/(\d+)\.md', filename)
        law = re.fullmatch(r'laws/(\d+)-[^/]+\.md', filename)
        if bill:
            metadata = bill_metadata(read(head, filename) or '')
            bills.append(dict(id=int(bill[1]), **metadata))
            reasons.extend(metadata['reasons'])
        elif law:
            change = compare_law(int(law[1]), read(base, filename), read(head, filename))
            laws.append(change)
            reasons.extend(change['reasons'])
        else:
            reasons.append('unsupported file in diff')
    if len(bills) != 1:
        reasons.append('expected one bill record')
    if not laws:
        reasons.append('no law text in diff')
    if len({law['id'] for law in laws}) != len(laws):
        reasons.append('multiple files for one law')
    return dict(number=number, base=base, head=head, bills=bills, laws=laws,
                status='incomplete' if reasons else 'compared', reasons=sorted(set(reasons)))


def open_pulls():
    numbers = set()
    for page in range(1, 101):
        with urlopen(f'{API}?state=open&per_page=100&page={page}&sort=created&direction=asc',
                     timeout=45) as response:
            rows = json.load(response)
        for item in rows:
            if item['base']['ref'] == 'main':
                numbers.add(int(item['number']))
        if len(rows) < 100:
            return sorted(numbers)
    raise ValueError('Pagination limit reached')


def collect(numbers, folder):
    """Read Git objects only. No working tree, hooks, submodules or upstream builds."""
    def git(*args):
        return subprocess.check_output(['git', *args], cwd=folder, timeout=300)

    if not numbers:
        return []
    git('init', '--bare', '--quiet')
    refs = ['+refs/heads/main:refs/heads/main'] + [
        f'+refs/pull/{n}/head:refs/pull/{n}/head' for n in numbers]
    git('fetch', '-q', '--no-tags', URL+'.git', *refs)
    main = git('rev-parse', 'refs/heads/main').decode().strip()
    results = []
    for number in numbers:
        head = git('rev-parse', f'refs/pull/{number}/head').decode().strip()
        base = git('merge-base', main, head).decode().strip()
        diff = git('diff', '--no-renames', '--no-ext-diff', '--name-status', '-z', base, head).decode()
        tokens = diff.split('\0')[:-1]
        statuses = dict(zip(tokens[1::2], tokens[::2]))

        def read(ref, name):
            if statuses[name] == ('A' if ref == base else 'D'):
                return None
            return git('cat-file', 'blob', f'{ref}:{name}').decode()

        try:
            result = compare_pull(number, base, head, statuses, read)
        except ValueError as exc:
            result = dict(number=number, base=base, head=head, status='error',
                          reasons=[str(exc)], laws=[], bills=[])
        results.append(result)
    return results


def pension_rechecks(pulls, full_scan, catalog):
    """Flag drift without rewriting the reviewed inputs or inferring new rates."""
    heads = {pr['number']: pr['head'] for pr in pulls}
    rechecks = []
    for item in catalog['bills']:
        number = item['pr']
        if number not in heads and not full_scan:
            continue
        head = heads.get(number)
        if head != item['sourceHead']:
            rechecks.append(dict(pr=number, billId=item['billId'], pinned=item['sourceHead'],
                                 observed=head, reason='revision changed' if head else 'absent from open bills'))
    return rechecks


def totals(report):
    counts = Counter(pr['status'] for pr in report['pulls'])
    summary = {k: counts[k] for k in ('compared', 'incomplete', 'error')}
    complete = [(pr['number'], law) for pr in report['pulls']
                if pr['status'] == 'compared' for law in pr['laws']]
    for key in ('new_missing', 'resolved', 'new_skipped'):
        summary[key] = sum(len(law[key]) for _, law in complete)
    summary['model_rechecks'] = len({
        (n, law['id'], item.get('calculator') or item.get('theorem'))
        for n, law in complete for item in law['recheck']
        if item.get('calculator') or item.get('theorem')})
    summary['section_rechecks'] = len({
        (n, law['id'], item['section']) for n, law in complete for item in law['recheck']})
    return summary


def markdown(report):
    counts = totals(report)
    lines = ['# Live Knesset · בדיקת הצעות חוק', '',
             f"{counts['compared']} compared · {counts['incomplete']} incomplete · {counts['error']} errors", '',
             f"Compared proposals · {counts['new_missing']} newly missing pairs · {counts['resolved']} pairs cleared or reclassified · "
             f"{counts['model_rechecks']} model rechecks · {counts['section_rechecks']} mapped sections to review", '',
             f"{counts['new_skipped']} new skipped candidate groups have unknown target status. "
             "See new_skipped in the artifact for each reason.", '',
             'Each proposal is compared with its own Git merge base. Checks cover explicit body '
             'section numbers only. Unqualified references may refer to another law. Lists, '
             'subsections, schedules, implicit links and legal meaning require separate review. '
             'A cleared lookup may reflect a removed or reclassified citation. Partial proposals are excluded '
             'from totals of changed lookups. Recheck flags identify dependencies only.', '',
             f'[Live Knesset source]({URL}) · CC BY-SA 4.0 · See report.json for revisions and evidence.', '',
             '| PR | Applied | Result | Law and affected sections | New missing / cleared | New skipped | Recheck |',
             '|---|---|---|---|---|---|---|']
    for pr in report['pulls']:
        complete = pr['status'] == 'compared'
        applied = ', '.join(b['applied'] or '?' for b in pr['bills'])
        status = ', '.join(pr['reasons']) or 'compared'
        for law in pr['laws'] or [None]:
            changed = review = lookups = skipped = 'unknown'
            if law:
                labels = law['changed'] + ['+'+s for s in law['added']] + ['−'+s for s in law['removed']]
                changed = f"{law['id']} · "+', '.join(labels)
                if complete:
                    skipped = len(law['new_skipped'])
                    if law['after']['citations'] or law['before']['citations']:
                        lookups = f"{len(law['new_missing'])} / {len(law['resolved'])}"
                review = ', '.join(str(item.get('theorem') or item.get('calculator') or item['section'])
                                   for item in law['recheck']) or 'no mapped match'
            num = pr['number']
            lines.append(f'| [#{num}]({URL}/pull/{num}) | {applied} | {status} | {changed} | {lookups} | {skipped} | {review} |')
    if report.get('pension_rechecks'):
        warnings = [f"**Review pension snapshot {r['billId']}** · PR #{r['pr']} {r['reason']}"
                    for r in report['pension_rechecks']]
        lines[2:2] = warnings + ['']
    return '\n'.join(lines)+'\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pulls', default='', help='Quoted PR numbers, e.g. "779 781". Default: all open PRs.')
    parser.add_argument('--lean', action='store_true', help='Replay candidate body lookups and collect inbound links')
    parser.add_argument('--out', type=Path, default=Path('impact'))
    args = parser.parse_args()
    if args.pulls and not re.fullmatch(r'[1-9]\d*(?: +[1-9]\d*)*', args.pulls.strip()):
        parser.error('Use space-separated positive integers')
    numbers = sorted(set(map(int, args.pulls.split()))) if args.pulls else open_pulls()
    with tempfile.TemporaryDirectory() as folder:
        report = dict(source=URL, licence='CC BY-SA 4.0', pulls=collect(numbers, folder))
    catalog = json.loads((ROOT / 'docs/api/v1/pensions.json').read_text(encoding='utf-8'))
    report['pension_rechecks'] = pension_rechecks(report['pulls'], not args.pulls, catalog)
    report['totals'] = totals(report)
    summary = markdown(report)
    if args.lean:
        from bill_dependencies import enrich
        summary += '\n'+enrich(report)+'\n'
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out/'report.json').write_text(json.dumps(report, ensure_ascii=False)+'\n', encoding='utf-8')
    (args.out/'summary.md').write_text(summary, encoding='utf-8')
    if len(summary.encode()) > 950000:
        summary = '\n'.join(summary.splitlines()[:5])+' · See the live-knesset-impact artifact for the full report.\n'
    (args.out/'step.md').write_text(summary, encoding='utf-8')
    print(summary[:2000])
    for pr in report['pulls']:
        if pr['status'] == 'compared':
            for law in pr['laws']:
                if law['new_missing'] or law['resolved'] or law['recheck']:
                    print(f"#{pr['number']} law {law['id']} · newly missing {law['new_missing']}, "
                          f"cleared {law['resolved']}, recheck {law['recheck']}")
    if any(pr['status'] == 'error' for pr in report['pulls']):
        raise SystemExit('Some proposals could not be processed. See the artifact.')


if __name__ == '__main__':
    main()
