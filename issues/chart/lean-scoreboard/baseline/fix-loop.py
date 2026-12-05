# Fix-loop baseline query (lean-scoreboard, readers 2a). Run from the framework repo root:
#   python3 issues/chart/lean-scoreboard/baseline/fix-loop.py [END_ISO]
# Replaced by the akrogon command the readers fork seeds (1a). Reads akrogon's records only.
import json, glob, os, sys, math
END = sys.argv[1] if len(sys.argv) > 1 else '2026-12-03T23:59:59Z'
def iso(s): return s.replace('Z', '+00:00')
from datetime import datetime, timedelta
end = datetime.fromisoformat(iso(END)); d30 = (end - timedelta(days=30)).isoformat().replace('+00:00', 'Z'); VERIFY_FROM = '2026-11-23T00:00:00Z'
sat = set()
for p in glob.glob('issues/closed/**/state.yaml', recursive=True) + glob.glob('issues/open/**/state.yaml', recursive=True):
    if 'satellite' in p: sat.add(os.path.basename(os.path.dirname(p)))
log = [json.loads(l) for l in open('issues/log.jsonl')]
merged = {r['slug']: r['ts'] for r in log if r['to'] == 'merged' and d30 <= r['ts'] <= END}
def rng(k, n):  # 95% range of a share k/n (normal approximation)
    if n == 0: return 'n=0'
    p = k / n; h = 1.96 * math.sqrt(p * (1 - p) / n); return f'{100*p:.1f}% (k={k}, n={n}, ±{100*h:.1f})'
def repair(slugs):
    rev = mrg = 0; zero = 0
    for s in slugs:
        rows = [r for r in log if r['slug'] == s]
        a = sum(1 for r in rows if r['from'] == 'check.review' and r['to'] in ('check.repair', 'check.fix'))
        b = sum(1 for r in rows if r['from'] == 'merge' and r['to'] in ('check.repair', 'check.fix'))
        rev += a; mrg += b; zero += (a + b == 0)
    n = len(slugs)
    return f'{(rev+mrg)/n:.2f} per leaf (from review {rev/n:.2f}, from merge {mrg/n:.2f}; leaves with none {rng(zero, n)})' if n else 'n=0'
groups = {'all': list(merged), 'non-satellite': [s for s in merged if s not in sat]}
print(f'window repair rounds and merge red: {d30} .. {END}; verify red: {VERIFY_FROM} .. {END}')
for g, slugs in groups.items(): print(f'repair rounds, merged leaves, {g}: {repair(slugs)}')
runs = [json.loads(l) for l in open('issues/verify-runs.jsonl')]
for g in groups:
    first = final = rescued = n = 0
    for r in runs:
        if r.get('scope') != 'merge' or not (VERIFY_FROM <= r.get('start', '') <= END) or 'end' not in r: continue
        if g == 'non-satellite' and r.get('leaf') in sat: continue
        c = [x for x in r['commands'] if x['name'] == 'verify']
        if not c or 'exit' not in c[0]: continue
        c = c[0]; n += 1
        fr = c['exit'] != 0 or 'rerun' in c
        first += fr; final += c['exit'] != 0; rescued += ('rerun' in c and c['exit'] == 0)
    print(f'merge verify, {g}: first-run red {rng(first, n)}; final red {rng(final, n)}; red first, green after rerun {rng(rescued, n)}')
att = [json.loads(l) for l in open('issues/merge-attempts.jsonl')]
for g in groups:
    rows = [a for a in att if d30 <= a['start'] <= END and not (g == 'non-satellite' and a['holder'] in sat)]
    red = sum(1 for a in rows if a['outcome'] in ('red', 'ejected'))
    print(f'merge attempts, {g}: red or ejected {rng(red, len(rows))}')
