#!/usr/bin/env python3
"""Build one row per tracked test file. Read-only. Usage: python3 table.py [repo-root] > table.json
Run from anywhere. Writes JSON to stdout."""
import json, os, re, subprocess, sys, shlex

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../../../../..'))
os.chdir(ROOT)
tracked = subprocess.check_output(['git', 'ls-files'], text=True).splitlines()
tracked_set = set(tracked)
TEST_RE = re.compile(r'\.(test|spec)\.(ts|tsx|js|mjs|cjs)$')
tests = [p for p in tracked if TEST_RE.search(p) and not p.startswith('issues/')]
scripts = json.load(open('package.json'))['scripts']

# ---------- script graph ----------
def split_cmds(cmd):
    return [c.strip() for c in re.split(r'\s*&&\s*', cmd)]

def children(name):
    out = []
    for c in split_cmds(scripts[name]):
        try: toks = shlex.split(c)
        except ValueError: toks = c.split()
        if 'run' in toks and toks[0] == 'bun':
            for t in toks[toks.index('run') + 1:]:
                if t in scripts: out.append(t)
    return out

def closure(start):
    seen, stack = [], [start]
    while stack:
        n = stack.pop()
        if n in seen: continue
        seen.append(n); stack.extend(children(n))
    return seen

verify_scripts = closure('framework:verify')
hooks_verify_scripts = closure('hooks:verify')

def bun_test_targets(cmd):
    """Return list of (paths, ignores) for each `bun test` command in cmd."""
    res = []
    for c in split_cmds(cmd):
        try: toks = shlex.split(c)
        except ValueError: toks = c.split()
        for i in range(len(toks) - 1):
            if toks[i] == 'bun' and toks[i + 1] == 'test':
                paths, ign = [], []
                for t in toks[i + 2:]:
                    if t == '--': continue
                    if t.startswith('--path-ignore-patterns='): ign.append(t.split('=', 1)[1])
                    elif t.startswith('-'): continue
                    else: paths.append(os.path.normpath(t))
                res.append((paths, ign))
                break
    return res

BUN_TEST_FILE = re.compile(r'(\.test\.|\.spec\.|_test\.|_spec\.)(ts|tsx|js|mjs|cjs|jsx)$')
def expand(paths, ign):
    hit = set()
    for p in paths:
        for t in tracked:
            if not BUN_TEST_FILE.search(t): continue
            if 'node_modules/' in t: continue
            if t == p or t.startswith(p.rstrip('/') + '/'):
                if any(t == g or t.startswith(g.rstrip('/') + '/') for g in ign): continue
                hit.add(t)
    return hit

reach = {}          # test file -> list of script names (bun test) that run it, any script
for name, cmd in scripts.items():
    for paths, ign in bun_test_targets(cmd):
        for t in expand(paths, ign):
            reach.setdefault(t, []).append(name)

# non-bun-test references: any tracked code/config file naming the test's basename
def other_refs(path):
    base = os.path.basename(path)
    try:
        out = subprocess.run(['git', 'grep', '-l', '-F', base, '--', '*.ts', '*.js', '*.mjs', '*.cjs', '*.json', '*.py', '*.sh', '*.yaml', '*.yml', '*.toml', ':!issues/'], capture_output=True, text=True).stdout.splitlines()
    except Exception:
        out = []
    return [o for o in out if o != path]

# ---------- per-file signals ----------
IMPORT_RE = re.compile(r'''(?:from\s+|import\s+|require\(\s*|import\(\s*)(['"])([^'"\n]+)\1''')
DYN_IMPORT_RE = re.compile(r'\bimport\(\s*[^\'")]|\brequire\(\s*[^\'")\s]|createRequire')   # import(variable), require(variable), createRequire
SPAWN_RE = re.compile(r'Bun\.spawn|Bun\.\$|\$`|child_process|new Worker\(|chromium|playwright|Bun\.serve|createServer|\bfetch\(')
LIT_PATH_RE = re.compile(r'''['"`]((?:\.claude|integrations|shared)/[A-Za-z0-9_./@-]+\.[a-z0-9]{1,5})['"`]''')
READ_RE = re.compile(r'readFileSync|readFile\(|Bun\.file\(|readdirSync|readdir\(|existsSync|statSync|Glob\(')
CASE_RE = re.compile(r'^\s*(?:test|it)(?:\.(?:each|only|skip|todo|if|skipIf|serial|concurrent)(?:\([^)]*\))?)*\s*\(', re.M)
TEXT_ASSERT_RE = re.compile(r'\.(toContain|toMatch|not\.toContain|not\.toMatch)\(|\.includes\(')
EXPECT_RE = re.compile(r'\bexpect\(')
BUN_TEST_SPAWN_RE = re.compile(r'''['"]bun['"]\s*,\s*\[\s*['"]test['"]|['"`]bun test |\bbun\s+test\s+[.\w/$]''')
RISK_PATH = re.compile(r'auth|login|oauth|access-gate|secret|credential|purchase|billing|spend|budget|payment|decommission|shutdown|discard|deploy|domain|cloudflare|wrangler|dataforseo|ahrefs|formspark|index-urls|lens|integrations/|cf-|ledger|migration|update', re.I)
RISK_TEXT = re.compile(r'api[_-]?key|\bsecret|credential|oauth|password|\blogin\b|access[-_ ]?gate|authoriz|permission|purchase|billing|payment|\bspend|budget|invoice|decommission|destroy|data loss|cloudflare|wrangler|dataforseo|ahrefs|formspark|monkey ?indexer|api\.github|\bDNS\b|\bdeploy', re.I)

def resolve(spec, frm):
    base = os.path.normpath(os.path.join(os.path.dirname(frm), spec))
    cands = [base] + [base + e for e in ('.ts', '.tsx', '.js', '.mjs', '.cjs', '.json', '.d.ts')] + [os.path.join(base, 'index' + e) for e in ('.ts', '.js', '.mjs')]
    if base.endswith('.js'): cands.append(base[:-3] + '.ts')
    if base.endswith('.mjs'): cands.append(base[:-4] + '.mts')
    for c in cands:
        if c in tracked_set: return c
    return None

def area(p):
    if p.startswith('.claude/hooks/tests/'): return 'hooks-tests'
    if p.startswith('.claude/hooks/'): return 'hooks-other'
    m = re.match(r'\.claude/skills/([^/]+)/', p)
    if m: return 'skill:' + m.group(1)
    if p.startswith('.claude/workflow/'): return 'workflow'
    if p.startswith('.claude/workspaces/'): return 'workspaces'
    if p.startswith('.claude/scoreboard/'): return 'scoreboard'
    if p.startswith('integrations/'): return 'integrations'
    return 'other:' + p.split('/')[0]

rows = []
for p in tests:
    try: txt = open(p, encoding='utf-8', errors='replace').read()
    except OSError: continue
    rel_code, rel_data, unresolved, pkgs = [], [], [], []
    for _, spec in IMPORT_RE.findall(txt):
        if spec.startswith('.'):
            r = resolve(spec, p)
            if r is None: unresolved.append(spec)
            elif r.endswith('.json'): rel_data.append(r)
            else: rel_code.append(r)
        elif spec.startswith('/'):
            pass
        else:
            pkgs.append(spec)
    ext_pkgs = sorted({s for s in pkgs if not s.startswith('node:') and s not in ('bun:test', 'bun', 'fs', 'path', 'os', 'crypto', 'url', 'util', 'assert', 'child_process', 'fs/promises', 'http', 'net', 'events', 'stream', 'zlib', 'readline', 'process', 'module', 'vm', 'worker_threads', 'timers/promises', 'bun:sqlite')})
    rows.append({
        'path': p, 'area': area(p), 'lines': txt.count('\n') + (0 if txt.endswith('\n') else 1),
        'cases': len(CASE_RE.findall(txt)), 'expects': len(EXPECT_RE.findall(txt)), 'text_asserts': len(TEXT_ASSERT_RE.findall(txt)),
        'rel_code': sorted(set(rel_code)), 'rel_data': sorted(set(rel_data)), 'unresolved': sorted(set(unresolved)), 'ext_pkgs': ext_pkgs,
        'dyn_import': bool(DYN_IMPORT_RE.search(txt)), 'spawns': bool(SPAWN_RE.search(txt)), 'reads': bool(READ_RE.search(txt)),
        'bun_test_spawn': bool(BUN_TEST_SPAWN_RE.search(txt)),
        'scripts': sorted(reach.get(p, [])),
        'verify_scripts': sorted(s for s in reach.get(p, []) if s in verify_scripts),
        'risk_path': bool(RISK_PATH.search(p)), 'risk_text': sorted({m.group(0).lower() for m in RISK_TEXT.finditer(txt)})[:8],
        'emdash': 'emdash' in p.lower(),
        'lit_paths': sorted(set(LIT_PATH_RE.findall(txt))), 'lit_missing': sorted({x for x in set(LIT_PATH_RE.findall(txt)) if x not in tracked_set and not os.path.exists(x)}),
        'walk_text': bool(re.search(r'hooks/index\.ts|advance-phase|recheck-completion|hook-state|\.hook-state\.json|record-step', txt)),
        # D2 signals: the file checks a real artifact (exists), a parsed contract (JSON or YAML parse) or a digest
        'd2': sorted({m.group(0).rstrip('(') for m in re.finditer(r'existsSync\(|statSync\(|lstatSync\(|accessSync\(|JSON\.parse\(|loadYaml|yaml\.load|YAML\.parse|parseYaml|createHash|sha256|CryptoHasher|Bun\.hash', txt)}) + (['json-import'] if rel_data else []),
        'skip_todo': bool(re.search(r'\b(?:test|it|describe)\.(?:skip|todo|skipIf|if)\b', txt)),
    })
for r in rows:
    r['other_refs'] = other_refs(r['path']) if not r['scripts'] else []
json.dump({'root': ROOT, 'head': subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip(), 'verify_scripts': verify_scripts, 'hooks_verify_scripts': hooks_verify_scripts, 'rows': rows}, sys.stdout)
