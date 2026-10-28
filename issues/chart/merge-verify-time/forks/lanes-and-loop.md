# Lanes and the balancing loop

## Question

Q1. Once the chain cost is gone, how is the remaining verify kept short: rebalance the hand-kept rest lanes, a duration-ordered pool, or leave the lanes?

Q2. What balancing loop stops the next costly proof from quietly landing in the merge gate: a hard wall-time cap, a structural guard, a written target, a per-test time limit, or a duration sensor?

Q3. What target do the leaves prove against?

### Carries

- merge-speed lanes fork (issues/chart/merge-speed/forks/lanes.md, operator 2026-10-20): four hand-kept `bun run --sequential` rest lists, no new runner; "A pool stays available if the lists drift again."
- Shapes audit: a cost criterion names structural work removed or beats a baseline measured on the same host with before and after recorded; a guessed wall-second cap is refused.

## Findings

- After the chain work, rest-b (255 s) is the next ceiling; cheap adds 14.5 s, so verify lands near 4.5 min without a lane change (B,C, latest merge log).
- Pre-cutover baseline on this host (A, issues/verify-runs.jsonl): 41 green merge runs 2026-10-24..26, median 5.95 min, best 4.01 min.
- Hard cap rejected by all slots: noisy on a shared host, turns load into red merges.
- C: separate cheap-stage guard against live tools in merge paths. A, B: the fail-closed replay is the guard for the only path that exists; add another only for a distinct failure. Inspected 2026-10-28: every other `delete process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION` sits in capture or live-replay scripts outside verify (record-homepage-chain.ts, run-satellite-live-replay.ts, run-satellite-update-replay.ts, run-satellite-cadence-capture.ts) or restores a saved value (satellite-review-spine.test.ts).
- C (R4): the two chain tests carry 900 s timeouts with a comment normalizing minutes-long live runs, so the next slow test needs no argument. A per-test timeout set from a measured value with margin is a cheap sensor that fires in the test that regressed.
- B,C: sensors exist (stage wall times, per-script `Done in`, per-step `duration_ms`) but nothing compares them to a target. A per-script duration history across runs belongs to the command that records verify runs (akrogon), not to this repo's tests (A); C rejects it as a cheap-stage check because history is generated state.

## Taken

A's pick under autopilot, 2026-10-28.

- Q1: rebalance the four rest lists by moving scripts between them, using the post-change merge log, so the longest lane is shorter than today's second-longest (rest-b 255 s). No pool, no new runner. Reason: a list edit, consistent with the 2026-10-20 operator decision; the pool is machinery needing its own prerequisite leaf and is only worth it if the lists drift again after this. Consultants: (A,B,C) on rebalance after measurement.
- Q2: three cheap parts, no new runner and no hard cap.
  1. The fail-closed chain replay (chain-evidence Q1) is the guard for the live-tool path; no separate grep-style guard, since no second path exists today. Standing dissent: C wants a separate cheap-stage guard.
  2. The chain tests' 900 s timeouts drop to about three times their measured post-change duration, so a return of live tools or another multiplied build fails in the test that caused it, at leaf review time, instead of silently stretching the merge lane (C's R4).
  3. The fixture summary reports what actually ran (chain-evidence).
  A per-script duration sensor across runs is recorded for akrogon, off route here.
- Q3: the chain leaf proves structural removal (no lighthouse or blepsis process during `framework:verify`, chain builds per verify reduced); the lane leaf proves `framework:verify` on this host below the pre-cutover median 5.95 min (recorded baseline) and its longest core lane below the 255 s second-longest lane of the 2026-10-28 log, before and after recorded. Expected outcome under 4 min (B,C); not a cap.

### Correction after final check (A's pick, 2026-10-28, from slots/final-check-B.md and final-check-C.md)

- Chain proof target restated (B, C F3.1): no lighthouse or blepsis process starts during `test:satellite-fixture-network` and `test:satellite-network`, and live audited passes per verify go from 7 to 0 with the build count unchanged. `test:lighthouse-floor` keeps its own live use (inspected: lighthouse-floor.test.ts spawns the real gate), outside this outcome.
- Lane target (B, C F3.2): `framework:verify` on this host below 4.01 min, the best pre-cutover green merge run (issues/verify-runs.jsonl, 2026-10-24..26), before and after logs recorded. Beating the 5.95 min median alone is not enough: L1 likely does that with no lane change. If the lists cannot reach it, the leaf reports the measured floor and the blocking script instead of claiming done.
- Uncovered live path (C F3.3): phases in `fixture-network/phases/phases.ts` run in the runner's main process with no time limit. The `test:satellite-fixture-network` script gets a total time limit of about three times its measured post-change duration, the same sensor as the two bun tests, so a future phase that reaches live tools fails in its own leaf.
- Total-time regression sensor across runs (B): belongs to the command that records verify runs (akrogon `verify-runs.jsonl`); recorded only, off route for this framework chart. Standing dissent: B wants an owned trigger in this chart.
