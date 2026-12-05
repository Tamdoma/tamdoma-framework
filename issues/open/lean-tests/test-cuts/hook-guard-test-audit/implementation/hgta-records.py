import re, glob, sys, os
leaf = '/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit'
verdict_dir = sys.argv[1]
listed = [m.group(1) for m in (re.match(r'^- `(\.claude/hooks/tests/[^`]+)` \(\d+ lines', l) for l in open(leaf + '/design.md')) if m]
runners = ['.claude/hooks/tests/scan-context-loading.ts', '.claude/hooks/tests/scan-mojibake.ts', '.claude/hooks/tests/test-satellite-network-paths.ts']
keep_only = {'.claude/hooks/tests/validate-yaml-frontmatter.test.ts', '.claude/hooks/tests/unit-verdict-blocks.test.ts'} | set(runners[:2])
codes = {'DUP', 'CAUGHT', 'TEXT', 'GONE', 'NOFAIL', 'KEEP'}
secs, errors = {}, []
for path in sorted(glob.glob(os.path.join(verdict_dir, '*.md'))):
    cur = None
    for ln in open(path):
        m = re.match(r'^## (?:file|runner): (\S+) inventory: (\d+)', ln)
        if m:
            cur = m.group(1); secs[cur] = {'inv': int(m.group(2)), 'cases': [], 'rows': [], 'batch_obj': False, 'deletes': 0}; continue
        if cur is None: continue
        m = re.match(r'^- case: (.+)$', ln)
        if m: secs[cur]['cases'].append(m.group(1).strip()); continue
        if re.match(r'^- objection: \S.*\| answer: \S', ln): secs[cur]['batch_obj'] = True; continue
        m = re.match(r'^- verdict: (.+?) \| code: (\w+) \| reason: ([^|]*)', ln)
        if m:
            case, code, reason = m.group(1).strip(), m.group(2), m.group(3).strip()
            secs[cur]['rows'].append(case)
            tag = cur + ' / ' + case
            if code not in codes: errors.append(tag + ': invalid code ' + code)
            if len(reason) < 8: errors.append(tag + ': blank reason')
            if code != 'KEEP':
                secs[cur]['deletes'] += 1
                if cur in keep_only: errors.append(tag + ': delete verdict on a protected file')
                if not re.search(r'\| objection: \S[^|]*\| answer: \S', ln): errors.append(tag + ': delete without objection and answer')
                if code in ('DUP', 'CAUGHT') and '| catcher: ' not in ln: errors.append(tag + ': no catcher')
                if (code in ('DUP', 'CAUGHT') or '| risk: ' in ln) and '| plant: ' not in ln: errors.append(tag + ': no plant')
for f in listed + runners:
    s = secs.get(f)
    if s is None: errors.append('no section: ' + f); continue
    rows, cases = s['rows'], s['cases']
    if len(cases) != s['inv']: errors.append(f + ': ' + str(len(cases)) + ' case lines != inventory ' + str(s['inv']))
    miss = [c for c in cases if c not in rows]
    if miss: errors.append(f + ': cases without verdict: ' + '; '.join(miss[:3]))
    extra = [r for r in rows if r not in cases]
    if extra: errors.append(f + ': verdicts naming no case: ' + '; '.join(extra[:3]))
    if len(set(rows)) != len(rows): errors.append(f + ': duplicate verdict rows')
    if s['deletes'] == 0 and not s['batch_obj']: errors.append(f + ': all-keep section without objection and answer')
if errors:
    print('RECORDS INCOMPLETE', len(errors))
    for e in errors[:30]: print(' ', e)
    sys.exit(1)
print('RECORDS COMPLETE:', len(listed), 'files and', len(runners), 'runners')
