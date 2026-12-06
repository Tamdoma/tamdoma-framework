# Usage (from a worktree with the commit's changes staged):
#   python3 hgta-trailers.py <unit> <reason-for-non-verdict-paths> [verdict files...]
# Prints one unwrapped Test-Change line per staged test-classified path (akrogon src/test-files.ts rule).
import re, subprocess, sys
unit, other_reason, tables = sys.argv[1], sys.argv[2], sys.argv[3:]
seg = re.compile(r'(^|/)(test|tests|__tests__|fixtures|__fixtures__|spec|specs|testdata)/')
base = re.compile(r'(^|/)[^/]+(\.test\.|\.spec\.|\.e2e\.|_test\.)[^/]+$')
codes = {}
for t in tables:
    cur = None
    for ln in open(t):
        m = re.match(r'^## (?:file|runner): (\S+)', ln)
        if m: cur = m.group(1); codes.setdefault(cur, []); continue
        m = re.match(r'^- verdict: .+? \| code: (\w+) \|', ln)
        if m and cur and m.group(1) != 'KEEP': codes[cur].append(m.group(1))
out = subprocess.run(['git', 'diff', '--cached', '--name-status'], capture_output=True, text=True, check=True).stdout
for line in out.splitlines():
    status, *paths = line.split('\t')
    path = paths[-1]
    if not (seg.search(path) or base.search(path)): continue
    c = codes.get(path, [])
    if c:
        uniq = '+'.join(sorted(set(c)))
        what = 'file deleted' if status == 'D' else f'{len(c)} cases removed'
        print(f'Test-Change: {path} {uniq} — hook-guard-test-audit {unit} verdicts, {what}')
    else:
        print(f'Test-Change: {path} — hook-guard-test-audit {unit}: {other_reason}')
