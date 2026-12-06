# V1 trial reader (read-only). Run: python3 -I v1-trial.py <framework issues dir>
# Rule: issues/chart/verify-fixture-builds/slots/plan-final-shape.md "After the final check" item 2.
import json, os, statistics as st, sys
from datetime import datetime
CAP = '2026-12-05T22:10'
SLICE = '/sys/fs/cgroup/user.slice/user-1000.slice/user@1000.service/akrogon.slice/akrogon-land.slice/cpu.stat'
SNAP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'v1-throttle-snapshot.txt')
WATCH = ['verify-lane-split', 'verify-collapse', 'emdash-trim-area']
def secs(r): return (datetime.fromisoformat(r['end'].replace('Z', '+00:00')) - datetime.fromisoformat(r['start'].replace('Z', '+00:00'))).total_seconds()
d = sys.argv[1]
attempts = [json.loads(l) for l in open(d + '/merge-attempts.jsonl') if l.strip()]
verifies = [json.loads(l) for l in open(d + '/verify-runs.jsonl') if l.strip()]
fw = [r for r in attempts if r.get('repo') == 'framework' and r.get('end')]
base = [r for r in fw if '2026-12-01' <= r['start'] < CAP and r['attempt'] != '9f130608-a432-4c26-8039-a5bffc2f7111']  # 9f130608 started before the cap, hung, and ended under it: in neither window
after = [r for r in fw if r['start'] >= CAP][:10]
def legs(attempt_ids):
    rows = [c for v in verifies if v.get('scope') == 'merge' and v.get('attempt') in attempt_ids for c in v.get('commands', [])]
    return {'rows': len(rows), 'timeout_rows': sum(bool(c.get('timeouts') or (c.get('rerun') or {}).get('timeouts')) for c in rows),
            'rerun_rows': sum('rerun' in c for c in rows)}
def summary(rs):
    merged = [r for r in rs if r['outcome'] == 'merged']
    return {'attempts': len(rs), 'red': sum(r['outcome'] == 'red' for r in rs),
            'merged_median_min': round(st.median(secs(r) / 60 for r in merged), 1) if merged else None,
            'merged_stall_share_median': round(st.median(r['pressure']['cpu'] / 1e6 / secs(r) for r in merged if r.get('pressure')), 3) if merged else None,
            **legs({r['attempt'] for r in rs})}
log = [json.loads(l) for l in open(d + '/log.jsonl') if l.strip()]
merged_in_window = sorted({r.get('slug') for r in log if r.get('to') == 'merged' and str(r.get('ts', '')) >= CAP and r.get('slug')})
stat = dict(l.split() for l in open(SLICE))
snap = int(open(SNAP).read().split()[0]) if os.path.exists(SNAP) else None
print(json.dumps({'baseline_since_12_01': summary(base), 'after_cap_first_10': summary(after),
                  'after_attempts': [{'attempt': r['attempt'], 'holder': r['holder'], 'outcome': r['outcome'], 'min': round(secs(r) / 60, 1),
                                      'runs': [{'run': v['run'], 'failures': c.get('failures'), 'timeouts': c.get('timeouts'), 'rerun': c.get('rerun')}
                                               for v in verifies if v.get('attempt') == r['attempt'] for c in v.get('commands', [])]} for r in after],
                  'merged_since_cap': merged_in_window, 'inconclusive_after': [s for s in WATCH if s in merged_in_window],
                  'throttled_usec_now': int(stat['throttled_usec']), 'throttled_usec_snapshot': snap}, indent=1, default=str))
