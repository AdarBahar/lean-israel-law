"""Replay candidate body citations in Lean and find inbound instrument links."""
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
STRING = r'"(?:[^"\\]|\\.)*"'
HEADER = re.compile(r'^def (i\d+) : Instr := \{ id := "\d+", title := (' + STRING + '),')
EDGE = re.compile(r'\((' + STRING + '), (' + STRING + r'), (\d+)\)')


def inbound(ids, root=ROOT):
    """Only count resolved titles at their exact witness positions in this snapshot."""
    rows = json.loads((root / 'docs/data/laws.json').read_text(encoding='utf-8'))
    targets = {pos: (row[0], row[2]) for pos, row in enumerate(rows)
               if row[2] in ids and row[2] and '/' not in row[0]}
    found = {law_id: [] for _, law_id in targets.values()}
    seen = 0
    for shard in sorted((root / 'Gen').glob('shard-*.lean')):
        with shard.open(encoding='utf-8') as stream:
            for line in stream:
                header = HEADER.match(line)
                if not header:
                    continue
                seen += 1
                _, sep, refs = line.partition(', externalRefs := [')
                matches = list(EDGE.finditer(refs))
                if not sep or ', '.join(m[0] for m in matches) + '] }' != refs.rstrip():
                    raise ValueError(f'Unexpected external witness format in {shard.name}')
                for m in matches:
                    site, title, pos = m.groups()
                    target = targets.get(int(pos))
                    if target and target[0] == json.loads(title):
                        found[target[1]].append(dict(instrument=json.loads(header[2]), site=json.loads(site),
                                                     shard=shard.name, theorem=header[1]+'_external'))
    if seen != len(rows):
        raise ValueError('Incomplete generated citation corpus')
    return found


def replay(snapshots):
    payload = [{key: snap[key] for key in ('sections','citations')} for snap in snapshots]
    if not payload:
        return []
    result = subprocess.run(['lake','env','lean','--run','tools/BillChecks.lean'],
                            cwd=ROOT, input=json.dumps(payload, ensure_ascii=False)+'\n',
                            text=True, capture_output=True, timeout=300)
    if result.returncode:
        raise RuntimeError('Lean citation replay failed: '+(result.stdout+result.stderr)[:1000])
    return json.loads(result.stdout)


def enrich(report):
    laws = [(pr, law) for pr in report['pulls'] if pr['status'] == 'compared' for law in pr['laws']]
    lines = ['## Lean citation replay and incoming references', '',
             'Lean reruns the body lookup on the extracted pairs. An incoming title citation '
             'is a lead for review. It does not identify the target section. '
             'The JSON lists source sites and baseline theorems. Incomplete proposals are excluded.', '']
    if not laws:
        return '\n'.join(lines + ['No complete comparisons to replay.'])
    refs = inbound({int(law['id']) for _,law in laws})
    # Identical base texts from many PRs need only one evaluation.
    indices, snapshots, keys = {}, [], []
    for _, law in laws:
        for side in ('before','after'):
            snap = law[side]
            key = (tuple(snap['sections']),tuple(map(tuple,snap['citations'])))
            if key not in indices:
                indices[key] = len(snapshots)
                snapshots.append(snap)
            keys.append(indices[key])
    checked = replay(snapshots)
    if len(checked) != len(snapshots):
        raise ValueError('Incomplete Lean replay')
    report['incoming_by_law'] = refs
    for i, (pr, law) in enumerate(laws):
        old, new = [set(map(tuple,checked[k])) for k in keys[2*i:2*i+2]]
        if new-old != set(map(tuple,law['new_missing'])) or old-new != set(map(tuple,law['resolved'])):
            raise ValueError(f"Mismatch between Lean and Python for PR {pr['number']}")
        cites = refs.get(int(law['id']))
        law['lean'] = {'before_missing':len(old),'after_missing':len(new),
                       'incoming_sites':None if cites is None else len(cites)}
        incoming = 'unknown' if cites is None else str(len(cites))
        lines.append(f"- #{pr['number']} · {law['id']} · {len(law['after']['citations'])} proposed pairs checked, "
                     f"{len(new-old)} newly missing, {len(old-new)} cleared. Incoming title citations: {incoming}.")
    return '\n'.join(lines)
