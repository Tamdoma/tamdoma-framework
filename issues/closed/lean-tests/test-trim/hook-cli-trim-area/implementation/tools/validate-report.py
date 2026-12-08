#!/usr/bin/env python3
# validate-report.py — structural validation of implementation/report.md
# per plan D12. Usage: python3 validate-report.py <report-path> <titles-inventory-json> <files-list>
# Exits non-zero and prints errors when the fragment fails any check.
import json, re, sys
from collections import Counter

report_path, inv_path, files_path = sys.argv[1], sys.argv[2], sys.argv[3]
report = open(report_path).read()
inv = json.load(open(inv_path))
files = open(files_path).read().split()
errors = []

sections = re.findall(r'^## file: (\S+)$', report, re.M)
if len(sections) != 99:
    errors.append(f'file sections: {len(sections)} != 99')
for f in files:
    if f not in sections:
        errors.append(f'missing section for {f}')
states = re.findall(r'^- filestate: (\S+)', report, re.M)
if len(states) != 99:
    errors.append(f'filestate rows: {len(states)} != 99')
for s in states:
    if s not in ('deleted','kept','kept-trimmed','gone'):
        errors.append(f'bad filestate {s}')

rows_re = re.findall(r'^- verdict: (.+?) \| state: (keep|delete) \| keepreason: (\S+) \| reason: (.*?) \| catcher: (.*?) \| risk: (\S+) \| plant: (.*?) \| evidence:', report, re.M)
for t, st, kw, reason, catcher, risk, plant in rows_re:
    if not t.strip():
        errors.append('blank verdict title')
    if st == 'keep' and kw in ('-', ''):
        errors.append('keep row missing keepreason: ' + t[:50])
    if st == 'delete' and not reason.strip():
        errors.append('delete row blank reason: ' + t[:50])
    if st == 'delete' and reason.startswith('redundant') and catcher.strip() in ('-',''):
        errors.append('redundant delete missing catcher: ' + t[:60])
    if st == 'delete' and risk == 'yes' and plant.strip() in ('-',''):
        errors.append('risk delete missing plant: ' + t[:60])

# fragment tails: truncated rows ending in a backslash or lone word fragment are forbidden
for t, st, *_ in rows_re:
    if t.endswith('\\'):
        errors.append('truncated verdict title fragment: ' + t[:60])
# coverage: every literal case of the actual base/head inventory appears once in its file section.
# the inventory argument is the casediff json (keys = short file stem, deleted/kept joined titles).
secmatch = re.split(r'^## file: ', report, flags=re.M)[1:]
cov = 0
dup = 0
for sec in secmatch:
    fname = sec.split('\n',1)[0].strip()
    short = fname.split('/')[-1].replace('.test.ts','')
    info = inv.get(short)
    if info is None:
        continue
    section_rows = re.findall(r'^- verdict: (.+?) \| state:', sec, re.M)
    for t in info.get('deleted', []) + info.get('kept', []):
        hits = [rt for rt in section_rows if rt == t or rt.endswith(t) or rt.startswith(t) or (len(t) > 25 and t in rt)]
        if not hits:
            cov += 1
            if cov < 6:
                print('UNCOVERED:', short, '|', t[:80])
        elif len(hits) > 1 and len(set(hits)) < len(hits):
            dup += 1
if cov:
    errors.append(f'{cov} inventory titles uncovered by verdict rows')
if dup:
    errors.append(f'{dup} inventory titles matched by multiple rows (possible duplicates)')
print('rows:', len(rows_re), 'sections:', len(sections), 'filestates:', dict(Counter(states)))
if errors:
    print('ERRORS:', len(errors))
    for e in errors[:20]:
        print(' ', e)
    sys.exit(1)
print('STRUCTURE OK')
