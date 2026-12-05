# A8 generator (plan.md D13): prints one Test-Change line per staged test-classified
# path. Verdict-backed paths cite their codes and unit; other paths take --note.
# Usage: python3 hlta-trailer-lines.py <repo> <unit> [--note '<one line>']
import re, sys, glob, os, subprocess
from collections import Counter
repo, unit = sys.argv[1], sys.argv[2]
note = sys.argv[sys.argv.index('--note') + 1] if '--note' in sys.argv else None
pat = re.compile(r'(^|/)(test|tests|__tests__|fixture|fixtures|__fixtures__|__snapshots__|e2e|spec|specs|testdata|golden|goldens)/|\.snap$|\.(test|spec|e2e)\.[^/]+$|_test\.[^/]+$')
staged = subprocess.run(['git', '-C', repo, 'diff', '--cached', '--name-status', '--no-renames'], capture_output=True, text=True, check=True).stdout.split('\n')
codes = {}
for vf in glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'verdicts', '*.md')):
    cur = None
    for ln in open(vf):
        m = re.match(r'^## (?:file|runner): (\S+)', ln)
        if m: cur = m.group(1); codes.setdefault(cur, Counter()); continue
        m = re.match(r'^- verdict: .+? \| code: (\w+) \|', ln)
        if cur and m and m.group(1) != 'KEEP': codes[cur][m.group(1)] += 1
bad = []
for row in filter(None, staged):
    status, path = row.split('\t', 1)
    if not pat.search(path): continue
    if codes.get(path):
        c = codes[path]
        what = 'file deleted' if status == 'D' else str(sum(c.values())) + ' cases removed'
        print('Test-Change: ' + path + ' ' + ','.join(sorted(c)) + ' — hook-lane-test-audit verdicts ' + unit + ', ' + what)
    elif note:
        print('Test-Change: ' + path + ' — hook-lane-test-audit ' + unit + ': ' + note)
    else:
        bad.append(path)
if bad:
    sys.stderr.write('no verdict delete and no --note for: ' + ', '.join(bad) + '\n'); sys.exit(1)
