# speedup-shape merged notes

## Q1 denominator

- 1a (A,B,C): the complete changed command, `bun run framework:verify:cheap` for I1 and `bun run test:playback-probe` for I2. After median ≤ 80% of before median over at least three alternating before/after pairs (B), base and head in the same session, same runtime as `bun run` reports it (B), loadavg recorded (C). Full-verify impact reported separately, not a gate (A,B,C). Cost: merge-verify wall moves only ~5% (I1) and ~0% (I2), which the operator was told before picking (C).
- 1b leaf loop (rejected, A,B,C): mixes agent and review time, so it is not repeatable.
- 1c merge-verify wall (rejected, A,B,C): no picked item can clear it. Even deleting cheap entirely saves ~11% (C).
- Statistic: median of the alternating pairs, fixed in the brief before measuring (B gives median, C asks for it to be fixed).
- Pitfalls: a dirty shared tree is removed by measuring only in the leaf worktree (C); load drift by alternating order and recording load (B,C); and a red base by fixing nothing outside the leaf (B).

## Q2 cheap shape

- 2a (A,B,C): one existing member list under `bun run --parallel --no-exit-on-error`, with `test:browser-owner` still inside cheap and cheap still before core. B switched from two lanes because of C's whole-command measurement (14.1 s vs 26.7 s). The recommendation is conditional on green proof in the leaf worktree (B).
- 2b two lanes (rejected, A,B,C): the whole-cheap gain is a projection close to the bar, it adds aliases and a partition to maintain, and nested lanes break `browser-owner.test.ts:456` (C). It stays a fallback only if the leaf finds a real dependency (B,C).
- The member count is 21 including `bun:verify-pin` (B). Preserve the actual list and hard-code no count (B).
- Pitfalls → removal: the `verify-aliases.test.ts:318` sequential-prefix pin is changed deliberately as a test change, while the reach-once lock stays green (B,C). Hidden shared writes or producer/consumer order are audited per member entrypoint before the flag change, the tree is checked unchanged after repeated parallel runs (B,C), and the contracts ledger append is a single writer (C). Masked failures: a planted break in two members must name both, exit non-zero and leave core unstarted (B,C).
- Open for the plan: does any member consume another member's output? Answer by tracing writes. A found dependency gets the smallest explicit ordering, never a retry (B).
- Added (C): one run of parallel cheap beside a core run, recording both walls, as evidence of fleet-level contention. A: record it, but don't gate on it.

## Q3 playback fix location

- 3a (A,B,C): the leaf decides by diagnosis under fixed bounds. Files are `playback-probe.test.ts` and, only when the defect is shown there, `playback-probe.mjs` (B,C). No assertion is weakened, the pause-persistence and re-entry callback expectations are kept, and a toggle that never pauses still fails (B,C). Temporary instrumentation is removed (B). There is no edit to motion-probe shared helpers (C).
- Rejected: test-only (A,B,C), because the test imports `TOGGLE_POINT_EXPR`/`measurePausePersist` from the probe and a product miss could hide (C). Probe-only (A,B,C), because there is no evidence the probe is wrong yet.
- Disagreement: if diagnosis stays inconclusive, C allows short attempts inside the existing 60 s overall ceiling. B rejects any new retry policy or shorter timeout as changing the evidence.
- Evidence: 68.06 s of the 98.17 s suite is this test (C, measured idle). Five strict red runs came from a playback pause/CDP timeout (`issues/chart/leaf-speed/forks/flaky-tests.md`).
- Open (B): does the first miss reproduce through the real probe on the unchanged page? The leaf answers this before any probe edit.
- Open (C): should the test record attempt count and per-attempt wait, so a future silent burn shows?

## Q4 split

- 4a (A,B,C): two independent leaves in one issue, with no `blocked-by` and disjoint files. One leaf is rejected because a red one blocks both gains (C). I1 before I2 is rejected because no input dependency exists (B,C).
- Disagreement: B wants the door to coordinate non-overlapping measurement windows. C asks who arbitrates. A: the door has no role after handoff, since dispatch is the command's, so the rule goes in each brief. Alternating base/head pairs in one session put drift on both sides, with load recorded beside each pair.
