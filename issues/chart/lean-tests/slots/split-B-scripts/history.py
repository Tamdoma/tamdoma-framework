#!/usr/bin/env python3
"""Rescued tests and catchers from issues/verify-runs.jsonl. Read-only.
Usage: python3 history.py table.json > history.json
rescued: merge rows where a command ends exit 0 and its rerun (the first run) was non-zero; titles from rerun.failures.
catcher: a file red in a final-red merge run whose leaf then changed a non-test source file before its next merge run."""
import json, os, re, subprocess, sys, collections
T = json.load(open(sys.argv[1])); ROOT = T['root']; os.chdir(ROOT)
rows = [json.loads(l) for l in open('issues/verify-runs.jsonl') if l.strip()]
merge = [r for r in rows if r.get('scope') == 'merge' and r.get('commands')]
texts = {r['path']: open(r['path'], errors='replace').read() for r in T['rows']}
cache = {}
def files_for(title):
    if title in cache: return cache[title]
    t = title.strip(); hits = []
    cands = [t]
    if ' > ' in t: cands.append(t.split(' > ')[-1].strip())
    for c in cands:
        if len(c) < 8: continue
        hits = [p for p, x in texts.items() if c in x]
        if hits: break
    cache[title] = hits
    return hits
TESTISH = re.compile(r'\.(test|spec)\.[a-z]+$|/(tests?|fixtures|recordings|golden|__snapshots__|e2e)/|^issues/|package\.json$|\.md$')
def git(*a):
    return subprocess.run(['git', *a], capture_output=True, text=True)
def patch_files(r):
    if not r.get('patch_base') or not r.get('sha'): return None
    o = git('diff', '--name-only', r['patch_base'], r['sha'])
    return set(o.stdout.split()) if o.returncode == 0 else None
def blob(sha, f):
    o = git('rev-parse', f'{sha}:{f}'); return o.stdout.strip() if o.returncode == 0 else None

rescued = collections.Counter(); rescue_titles = collections.defaultdict(set); unmatched = set(); first_red = collections.Counter()
final_red = []
for r in merge:
    for c in r['commands']:
        rr = c.get('rerun')
        if isinstance(rr, dict) and rr.get('exit') not in (0, None) and c.get('exit') == 0:
            for t in rr.get('failures') or []:
                fs = files_for(t)
                if len(fs) == 1: rescued[fs[0]] += 1; rescue_titles[fs[0]].add(t)
                else: unmatched.add(t)
        if c.get('exit') not in (0, None):
            final_red.append((r, c))
by_leaf = collections.defaultdict(list)
for r in merge: by_leaf[r.get('leaf')].append(r)
catchers = collections.Counter(); red_only = collections.Counter(); undecided = 0
for r, c in final_red:
    names = list(c.get('failures') or [])
    red_files = set()
    for t in names:
        fs = files_for(t)
        if len(fs) == 1: red_files.add(fs[0])
        else: unmatched.add(t)
    seq = sorted(by_leaf[r.get('leaf')], key=lambda x: x.get('start') or '')
    later = [x for x in seq if (x.get('start') or '') > (r.get('start') or '')]
    src_changed = None
    if later:
        n = later[0]; a, b = patch_files(r), patch_files(n)
        if a is not None and b is not None:
            src_changed = False
            for f in a | b:
                if blob(r['sha'], f) != blob(n['sha'], f) and not TESTISH.search(f):
                    src_changed = True; break
    if src_changed is None: undecided += 1
    for f in red_files:
        (catchers if src_changed else red_only)[f] += 1
since = min((r.get('start') or 'z') for r in merge)
json.dump({'merge_rows': len(merge), 'first_start': since, 'last_start': max((r.get('start') or '') for r in merge),
           'final_red': len(final_red), 'undecided': undecided,
           'rescued': dict(rescued), 'rescue_titles': {k: sorted(v) for k, v in rescue_titles.items()},
           'catchers': dict(catchers), 'red_only': {k: v for k, v in red_only.items() if k not in catchers},
           'unmatched_titles': sorted(unmatched)}, sys.stdout, indent=1)
