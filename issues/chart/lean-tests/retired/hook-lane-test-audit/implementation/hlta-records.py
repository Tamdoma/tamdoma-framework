# Record checker for hook-lane-test-audit verdict files (plan.md D5, Appendix A).
# Function checks only: every case judged once, valid code, non-blank reason,
# required fields present. It never judges whether a verdict is right.
import re, glob, sys, os, subprocess
from collections import Counter

LEAF = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORKTREE = '/home/ivan/.akrogon/worktrees/framework/hook-lane-test-audit'
BASE = os.environ.get('AKROGON_BASE') or '3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4'
CODES = {'DUP', 'CAUGHT', 'TEXT', 'GONE', 'NOFAIL', 'KEEP'}
RUNNERS = ['test:script-execution-gate', 'validators:verify-render-coverage-fixtures', 'test:cast-draft-changelog',
           'test:cf-domain-purchase:fixtures', 'test:satellite-network-blueprint', 'test:lens-connector']
PROTECTED_FILES = {'.claude/hooks/tests/' + n + '.test.ts' for n in
                   ('fixture-weave-recorder-repair', 'batch-scripts', 'gate-repairs-adapter', 'review-copy-edit')}
PROTECTED_CASES = {  # hygiene cases holding the runner second runs (brief B2)
    '.claude/hooks/tests/scratch-root-inventory.test.ts': ('coverage fixture drivers leave no .tmp', 'script-execution gate self-test writes no report'),
    '.claude/hooks/tests/scratch-writer-isolation.test.ts': ('routes scratch through os.tmpdir()',),
}

def titles(src):
    # First argument of each test()/it()/test.each(...)() call: the literal text
    # when it is one string literal, else the whitespace-normalized expression.
    out = []
    for m in re.finditer(r'^[ \t]*(?:test|it)(?:\.each\([\s\S]*?\n[ \t]*\](?: as const)?\))?\(\s*', src, re.M):
        i = j = m.end(); depth = 0
        while not (src[j] == ',' and depth == 0):
            c = src[j]
            if c in '\'"`':
                j += 1
                while src[j] != c: j += 2 if src[j] == '\\' else 1
            elif c in '([{': depth += 1
            elif c in ')]}': depth -= 1
            j += 1
        raw = src[i:j].strip()
        lit = re.fullmatch(r'([\'"`])((?:\\.|(?!\1).)*)\1', raw, re.S)
        out.append(lit.group(2).strip() if lit else ' '.join(raw.split()))
    return out

def listed():
    rows = [re.match(r'^- `(\.claude/hooks/tests/[^`]+)` \(\d+ lines, (\d+) cases\)', l) for l in open(LEAF + '/design.md')]
    return [(m.group(1), int(m.group(2))) for m in rows if m]

def base_titles(path):
    src = subprocess.run(['git', '-C', WORKTREE, 'show', BASE + ':' + path], capture_output=True, text=True, check=True).stdout
    return titles(src)

if sys.argv[1] == '--inventory':
    for t in base_titles(sys.argv[2]): print('- case: ' + t)
    sys.exit(0)

verdict_dir = sys.argv[1]
secs, errors = {}, []
for path in sorted(glob.glob(os.path.join(verdict_dir, '*.md'))):
    cur = None
    for ln in open(path):
        m = re.match(r'^## (?:file|runner): (\S+)', ln)
        if m:
            cur = m.group(1)
            if cur in secs: errors.append('section twice: ' + cur)
            secs[cur] = {'rows': [], 'batch_obj': False, 'deletes': 0}; continue
        if cur is None: continue
        if re.match(r'^- objection: \S.*\| answer: \S', ln): secs[cur]['batch_obj'] = True; continue
        m = re.match(r'^- verdict: (.+?) \| code: (\w+) \| reason: ([^|]*)', ln)
        if not m: continue
        case, code, reason = m.group(1).strip(), m.group(2), m.group(3).strip()
        secs[cur]['rows'].append(case)
        tag = cur + ' / ' + case
        if code not in CODES: errors.append(tag + ': invalid code ' + code)
        if reason == '': errors.append(tag + ': blank reason')
        if code == 'KEEP': continue
        secs[cur]['deletes'] += 1
        if cur in PROTECTED_FILES or any(k in case for k in PROTECTED_CASES.get(cur, ())):
            errors.append(tag + ': delete verdict on a protected file or hygiene case')
        if not re.search(r'\| objection: \S[^|]*\| answer: \S', ln): errors.append(tag + ': delete without objection and answer')
        if code in ('DUP', 'CAUGHT') and '| catcher: ' not in ln: errors.append(tag + ': no catcher')
        if (code in ('DUP', 'CAUGHT') or '| risk: ' in ln) and '| plant: ' not in ln: errors.append(tag + ': no plant')
expected = {f: Counter(base_titles(f)) for f, _ in listed()}
for f, n in listed():
    if sum(expected[f].values()) != n: errors.append(f + ': source holds ' + str(sum(expected[f].values())) + ' cases, design says ' + str(n))
expected.update({r: Counter(['whole runner']) for r in RUNNERS})
for f, want in expected.items():
    s = secs.get(f)
    if s is None: errors.append('no section: ' + f); continue
    got = Counter(s['rows'])
    miss, extra = want - got, got - want
    if miss: errors.append(f + ': cases without verdict: ' + '; '.join(list(miss)[:3]))
    if extra: errors.append(f + ': verdicts naming no case or twice: ' + '; '.join(list(extra)[:3]))
    if s['deletes'] == 0 and not s['batch_obj']: errors.append(f + ': all-keep section without objection and answer')
for f in secs:
    if f not in expected: errors.append('section for an unlisted path: ' + f)
if errors:
    print('RECORDS INCOMPLETE', len(errors))
    for e in errors[:40]: print(' ', e)
    sys.exit(1)
print('RECORDS COMPLETE:', len(expected) - len(RUNNERS), 'files and', len(RUNNERS), 'runners')
