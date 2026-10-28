# Design: verify-lane-balance

## Binding decisions, verbatim

### lanes-and-loop (issues/chart/merge-verify-time/forks/lanes-and-loop.md)

#### Taken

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

Ownership here: Q1 and the "Lane target" correction. Excluded: Q2 timeouts, summary and fail-closed replay, and the "Chain proof target restated" and "Uncovered live path" corrections belong to chain-recorded-audit. The duration-history sensor is off route.

### Carried lock

merge-speed lanes fork (issues/chart/merge-speed/forks/lanes.md, operator 2026-10-20): four hand-kept `bun run --sequential` rest lists, no new runner; a pool stays available if the lists drift again.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- No machinery: the change is list membership only; no runner, scheduler or duration file.
- Cost criterion: before and after measured on this host for both stages; the 4.01 min bound is a recorded baseline (best pre-cutover green merge verify), not a guess (A,B,C).
- No test keeps a hand-copied list of package.json scripts; criterion 2 is shown by reading the base and head lists.

## Leaf architecture

Owned surface: package.json `framework:verify:rest-a`, `rest-b`, `rest-c`, `rest-d` script lists and the member list of `framework:verify:core`; a script may move into or out of core's direct parallel set, which changes how many scripts run beside it, so such a move is measured like any other (A,C).

Consumers: `framework:verify:core` (`bun run --parallel`), `run-verify-stages.ts` (stage wall times), and the bun-test-isolation guard in `.claude/hooks/tests/verify-aliases.test.ts`, which reads package.json and must stay green. Scripts known to clash on shared resources (`test:port-parallel`, `test:browser-owner` exist for this class) must not be placed where they newly run beside a script using the same port or browser owner.

Open for the plan:
- The post-chain-recorded-audit per-script times, from a run at this leaf's base (blocked-by chain-recorded-audit puts that change in the base).
- Whether CPU contention changes when the Chrome-heavy live audits leave; measure, do not assume.

Exclusions: no script removed or changed; chain recordings and time limits belong to chain-recorded-audit.
