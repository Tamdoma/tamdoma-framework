#!/usr/bin/env python3
"""Class predicates, counts, risk moves and seeded samples. Read-only.
Usage: python3 classes.py table.json > classes.json   (summary on stderr)"""
import hashlib, json, os, re, subprocess, sys
ACCEPT_D = '--accept-d' in sys.argv
SEED = 'lean-tests-split-B-rebuttal-2026-12-04' if ACCEPT_D else 'lean-tests-split-B-2026-12-04'
T = json.load(open(sys.argv[1])); os.chdir(T['root']); R = T['rows']; by = {r['path']: r for r in R}
def git_grep_l(needle, *spec):
    return subprocess.run(['git', 'grep', '-l', '-F', needle, '--', *spec], capture_output=True, text=True).stdout.splitlines()
CODE = ['*.ts', '*.js', '*.mjs', '*.cjs', '*.json', '*.py', '*.sh', '*.yaml', '*.yml', ':!issues/']
def refs(path):
    # package.json is the file's own script line; selftest-timings.json is a timing log of every hooks test
    return [o for o in git_grep_l(os.path.basename(path), *CODE) if o != path and o != 'package.json' and not o.endswith('selftest-timings.json')]
def risk(r):
    return bool(r['risk_path'] or r['risk_text'])
def sample(cls, paths):
    return sorted(paths, key=lambda p: hashlib.sha256(f'{SEED}|{cls}|{p}'.encode()).hexdigest())[:10]
def lines(p):
    return by[p]['lines'] if p in by else sum(1 for _ in open(p, errors='replace'))
out = {'head': T['head'], 'seed': SEED, 'classes': {}}

# P1: runs no framework code. No relative code import, no dynamic import, no process/server/browser/fetch, only bun:test and node builtins; a verify script runs it.
p1_all = [r['path'] for r in R if not r['rel_code'] and not r['unresolved'] and not r['dyn_import'] and not r['spawns'] and not r['ext_pkgs'] and r['scripts']]
p1_dep = {p: refs(p) for p in p1_all}
p1_d2 = {p: by[p]['d2'] for p in p1_all if ACCEPT_D and by[p]['d2']}
p1_all = [p for p in p1_all if p not in p1_d2]
p1_risk = [p for p in p1_all if risk(by[p])]
p1_used = [p for p in p1_all if p1_dep[p] and p not in p1_risk]
p1 = [p for p in p1_all if p not in p1_risk and p not in p1_used]
out['classes']['P1'] = {'d2_moved': p1_d2, 'members': p1, 'risk_moved': {p: [('path' if by[p]['risk_path'] else '')] + by[p]['risk_text'] for p in p1_risk}, 'held_dependents': {p: p1_dep[p] for p in p1_used}}

# P2: run-*-proof.ts with no live dependent: nothing but its own unrun check tests imports or reads it, no recording stamp names it, no package script runs it.
tracked = subprocess.check_output(['git', 'ls-files'], text=True).splitlines()
runners = [p for p in tracked if re.search(r'(^|/)run-[^/]*-proof\.ts$', p)]
p2, p2_held, p2_risk = [], {}, {}
for p in runners:
    stem = os.path.basename(p)[:-3]
    rf = [o for o in git_grep_l(stem, *CODE) if o != p]
    live = []
    for o in rf:
        if o == 'package.json': live.append(o + ' (script)')
        elif '/fixtures/' in o or '/recordings/' in o: live.append(o + ' (recording stamp)')
        elif o in by and by[o]['scripts']: live.append(o + ' (test verify runs)')
        elif o not in by:
            txt = open(o, errors='replace').read()
            if re.search(r'''(from|import|require)\s*\(?\s*['"][^'"]*''' + re.escape(stem), txt) or re.search(re.escape(stem) + r'''\.ts['"`]''', txt): live.append(o + ' (code)')
    txt = open(p, errors='replace').read()
    if live: p2_held[p] = live
    elif re.search(r'formspark|cloudflare|dataforseo|ahrefs|purchase|deploy', os.path.basename(p), re.I): p2_risk[p] = 'name'
    else: p2.append(p)
out['classes']['P2'] = {'glob_total': len(runners), 'members': p2, 'risk_moved': p2_risk, 'held_dependents': p2_held}

# P3: no package script runs it: no `bun test` script reaches it, it is not a Playwright spec, and package.json does not name it.
p3_all = [r['path'] for r in R if not r['scripts'] and '.spec.' not in r['path'] and 'package.json' not in r['other_refs']]
LIVE = re.compile(r'/live/|live\.test\.|/smoke/')
p3_live = [p for p in p3_all if LIVE.search(p)]
p3_risk = [p for p in p3_all if p not in p3_live and risk(by[p])]
p3_code_dep = {}
for p in p3_all:
    # a dependent is a non-test code file (not a class P2 runner) or a test that a script runs
    d = [o for o in by[p]['other_refs'] if not o.endswith('selftest-timings.json') and ((o not in by and o not in p2) or (o in by and by[o]['scripts']))]
    if d and p not in p3_live and p not in p3_risk: p3_code_dep[p] = d
p3 = [p for p in p3_all if p not in p3_live and p not in p3_risk and p not in p3_code_dep]
out['classes']['P3'] = {'members': p3, 'live_smokes_excluded': p3_live, 'risk_moved': {p: [('path' if by[p]['risk_path'] else '')] + by[p]['risk_text'] for p in p3_risk}, 'held_dependents': p3_code_dep,
                         'specs_run_indirectly': [r['path'] for r in R if not r['scripts'] and ('.spec.' in r['path'] or 'package.json' in r['other_refs'])]}

# A runner leaves with its check tests or not at all: a runner whose importing test is outside class P3 moves to step 2 with it.
p2_with_check = {}
for p in list(p2):
    stem = os.path.basename(p)[:-3]
    imp = [r['path'] for r in R if any(os.path.basename(c)[:-3] == stem for c in r['rel_code'])]
    out_of_class = [t for t in imp if t not in p3]
    if out_of_class: p2.remove(p); p2_with_check[p] = out_of_class
out['classes']['P2']['members'] = p2; out['classes']['P2']['moved_with_check_test'] = p2_with_check

# P4: tests of deleted parts. A relative import that resolves to no tracked file, outside fixture text.
out['classes']['P4'] = {'members': [], 'note': 'every unresolved relative import (26 files) sits inside fixture text the test writes to a temp folder; a literal repo path that does not exist (39 files) is a temp-fixture path in all 11 files where every such path is missing. No script predicate separates these. Stays a step 2 reason code.',
                         'unresolved_import_files': len([r for r in R if r['unresolved']]), 'missing_literal_path_files': len([r for r in R if r['lit_missing']])}
# P5: a test or runner that starts `bun test` on a tracked test file verify also runs.
p5 = []
for p in tracked:
    if p.startswith('issues/') or '/renderers/' in p or not re.search(r'\.(ts|js|mjs)$', p): continue
    try: txt = open(p, errors='replace').read()
    except OSError: continue
    for m in re.finditer(r'''bun test\s+(\.?/?[\w./-]+\.test\.[a-z]+)|['"]test['"]\s*,[^\]\n]*?['"]([\w./-]+\.test\.[a-z]+)['"]''', txt):
        tgt = os.path.normpath((m.group(1) or m.group(2)))
        if tgt in by and by[tgt]['verify_scripts'] and not re.match(r'\s*(//|\*)', txt[txt.rfind('\n', 0, m.start()) + 1:m.start()]): p5.append([p, tgt])
out['classes']['P5'] = {'members': p5, 'note': 'bun-test-spawn mentions in 25 test files are comments, temp fixtures or the runner tests themselves'}
# P6: a test file two verify `bun test` scripts reach, or one script name listed twice in the verify closure.
scripts = json.load(open('package.json'))['scripts']
occ = {}
for s in T['verify_scripts']:
    for t in re.findall(r'[\w:.-]+', scripts[s]):
        if t in scripts and t != s: occ[t] = occ.get(t, 0) + 1
cmds = {}
for s in T['verify_scripts']:
    for c in re.split(r'\s*&&\s*', scripts[s]):
        if not c.startswith('bun run '): cmds.setdefault(c.strip(), []).append(s)
out['classes']['P6'] = {'members': [r['path'] for r in R if len(r['verify_scripts']) > 1], 'script_listed_twice': {k: v for k, v in occ.items() if v > 1}, 'same_command_twice': {k: v for k, v in cmds.items() if len(v) > 1}}

if ACCEPT_D:
    vs = T['verify_scripts']
    custom = []   # (script name, command) for every non-`bun test` command verify runs
    for sname in vs:
        for c in re.split(r'\s*&&\s*', scripts[sname]):
            c = c.strip()
            if c.startswith('bun run ') or re.search(r'\bbun test\b', c): continue
            custom.append((sname, c))
    # P6a: a Playwright spec that a verify `bun test` root also loads, while a verify Playwright runner runs it
    p6a, spec_bun_only = [], []
    for r in R:
        if '.spec.' not in r['path'] or not r['verify_scripts']: continue
        d = os.path.dirname(r['path']); runner = None
        for sname, c in custom:
            if r['path'] in c and 'playwright' in c: runner = sname
            for m in re.finditer(r'(\.claude/[\w./-]+\.(?:js|mjs|ts))', c):
                f = m.group(1)
                if os.path.dirname(f) in (d, os.path.dirname(d)) and os.path.exists(f) and 'playwright' in open(f, errors='replace').read(): runner = sname
        (p6a if runner else spec_bun_only).append({'spec': r['path'], 'bun_script': r['verify_scripts'], 'playwright_script': runner})
    # P6b: a custom runner command verify runs directly that a verified test also starts with the same flags
    p6b = []
    for sname, c in custom:
        m = re.search(r'(\.?/?\.claude/[\w./-]+\.(?:js|mjs|ts|py)|integrations/[\w./-]+\.ts)', c)
        if not m: continue
        f = os.path.normpath(m.group(1)); flags = re.findall(r'(--[\w-]+)', c[m.end():]); base = os.path.basename(f)
        segs = f.split('/')
        for r in R:
            if not r['verify_scripts']: continue
            txt = open(r['path'], errors='replace').read()
            for mm in re.finditer(re.escape(base) + r'''['"`]\)?\s*(,[^\]\n]*)?\]''', txt):
                near = txt[max(0, mm.start() - 300):mm.end() + 40]
                tail = mm.group(1) or ''
                if not all(seg in near for seg in segs[-3:-1]): continue
                if sorted(re.findall(r'(--[\w-]+)', tail)) == sorted(flags):
                    line = txt.count('\n', 0, mm.start()) + 1
                    p6b.append({'script': sname, 'command': c[:120], 'test': r['path'], 'line': line})
    out['classes']['P6'].update({'members': [x['spec'] for x in p6a] + sorted({x['script'] for x in p6b}), 'spec_double_load': p6a, 'spec_loaded_by_bun_only': spec_bun_only, 'runner_double_run': p6b,
                                 'bun_test_double_run': out['classes']['P5']['members']})
for k, c in out['classes'].items():
    m = c['members']
    if k in ('P1', 'P2', 'P3'):
        c['files'] = len(m); c['lines'] = sum(lines(p) for p in m); c['sample'] = sample(k, m)
        moved = list(c['risk_moved']); c['risk_files'] = len(moved); c['risk_lines'] = sum(lines(p) for p in moved)
        print(k, 'files', c['files'], 'lines', c['lines'], '| risk moved', c['risk_files'], c['risk_lines'], '| held', len(c.get('held_dependents', {})), file=sys.stderr)
    else:
        print(k, 'members', len(m), {x: (len(v) if hasattr(v, '__len__') and not isinstance(v, str) else v) for x, v in c.items() if x not in ('members', 'note')}, file=sys.stderr)
json.dump(out, sys.stdout, indent=1)
