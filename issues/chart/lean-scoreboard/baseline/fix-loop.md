# Fix-loop baseline, 2026-12-03

Query: `python3 issues/chart/lean-scoreboard/baseline/fix-loop.py [END_ISO]` from the repo root (readers 1a: saved commands until akrogon's command lands; 2a windows). Commit at run: 7277b65be1. akrogon: dbd2bc02. Satellite = leaf folder path under issues/ containing "satellite".

```text
window repair rounds and merge red: 2026-11-03T23:59:59Z .. 2026-12-03T23:59:59Z; verify red: 2026-11-23T00:00:00Z .. 2026-12-03T23:59:59Z
repair rounds, merged leaves, all: 1.53 per leaf (from review 1.07, from merge 0.46; leaves with none 20.7% (k=101, n=487, ±3.6))
repair rounds, merged leaves, non-satellite: 1.51 per leaf (from review 1.05, from merge 0.46; leaves with none 21.6% (k=99, n=459, ±3.8))
merge verify, all: first-run red 48.5% (k=114, n=235, ±6.4); final red 26.4% (k=62, n=235, ±5.6); red first, green after rerun 22.1% (k=52, n=235, ±5.3)
merge verify, non-satellite: first-run red 50.7% (k=102, n=201, ±6.9); final red 27.4% (k=55, n=201, ±6.2); red first, green after rerun 23.4% (k=47, n=201, ±5.9)
merge attempts, all: red or ejected 32.2% (k=231, n=718, ±3.4)
merge attempts, non-satellite: red or ejected 31.8% (k=214, n=673, ±3.5)
```

Earlier history is not comparable: test names from 2026-11-12, rerun from 2026-11-23, attempt link from 2026-11-25. A later chart claims a change only beyond the two-sample range (about the sum of both ± values).
