# Final check, slot B

Paths: `fw/` = /home/ivan/Work/infra/tamdoma/framework, `ak/` = /home/ivan/Work/infra/akrogon. Checked 2026-12-05 22:30 to 22:45Z. Baselines recomputed from `fw/issues/merge-attempts.jsonl` and `fw/issues/verify-runs.jsonl` since 12-01.

## P1: agree

## P2: four fixes

- **C1 Reds rule.** "Pass on the rerun step at the same sha" never produces a red. The verify row takes the rerun's exit (`ak/src/verify.ts`, comment above `durationsFor`), so those attempts are green. Since 12-01, 43 of 78 merge verify rows used the rerun step and 31 ended green. My point was a red whose next attempt at the same sha is green. Fix: count a red when a failing name sits in `timeouts` of either leg in `verify-runs.jsonl`. Baseline is 5 of 78 rows, so 2 or more in 10 happens by chance about 13% of the time. Report the rerun share beside 43 of 78, since harm from the cap shows there first.
- **C2 Benefit line.** 0.133 is the baseline median, so "falls below 0.133" passes by chance half the time. Medians of the five blocks of 10 merged attempts since 12-01: 0.129, 0.160, 0.123, 0.126, 0.133. Fix: below 0.123, the lowest block. Every trim leaf that merges in the window also lowers the stall, so print the count of trim leaves merged in the window beside the result. The metric itself is usable: a 50% quota loop added no host stall over an unthrottled one (one sample, noisy host).
- **C3 Reader.** `direct/v1-trial.py` prints `r.get('cause')`. None of the 72 rows since 12-01 has a `cause` field, and failing names are not in `merge-attempts.jsonl`. Fix: join `verify-runs.jsonl` on leaf and start time and print `failures`, `timeouts` and `rerun` per red. The 11.1 min and 0.133 baselines match my recompute. The slice has been active since 12-03 12:11, so `throttled_usec` holds across lands and resets only on reboot.
- **C4 Watcher message.** `slots/to-watch.md` still carries the old pass line (median 14.5, 2 red of 10, report pass or fail), and D reports the watcher acknowledged it. Send the new rule.

## P3: one fix

- `forks/merge-run-shape.md` Findings still read "(c) adds the cache where full runs are already rare" and hold neither figure. Write both with their lists: 57 of 398 merged lands (14%) touch 1d's root wiring as it now stands, without `_shared`, and 150 of 398 (38%) if `_shared` returns to the list. At 14% "rare" is roughly right, so my F7 objection stands only for the old list.

## P4: one fix

- An existing log cannot give the phase split. `fw/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/check-verify-1796503828136-2717368.log` has 13,598 timed test lines and 169 build lines, but 2 install lines and 11 write-profile lines. Fix: take time per test file and the build count from the log, and get the copy, install and convert split from one timed run of the emdash lane.

## P5: two fixes

- **C5 Slice.** `systemd-run --user --scope` lands in `app.slice` (ran it: `.../app.slice/run-p534781-i59197558.scope`). `app.slice` has CPUWeight 100 and `akrogon.slice` has 20, so each measured lane outranks every leaf 5 to 1. Fix: add `--slice=akrogon.slice` to the proof line.
- **C6 Cleanup.** "Removed at run end" does not happen when akrogon kills a run, and `/tmp` is tmpfs, so a leaked cache holds RAM. Fix: put the cache under the run's own temp folder (`/tmp/akr-run/run-*`, seen as the Chrome data dir in the live land) if akrogon removes that folder. I did not confirm who removes it.

## P6: agree

## Most important

C1 and C2. As written, the reds rule cannot count a rerun-recovered failure and the benefit line passes by chance half the time.
