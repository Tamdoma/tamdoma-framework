# Blind notes: merge-suite-truth / replay-consumer-cost, slot B

Checked 2026-11-23 on HEAD `cd021adb3d`, bun 1.4.5, host load average 27-37 during every probe. Tiers: `practitioner` is a probe or log count made today, `better-than-training` is source read today.

## Q1. Which merge-verify tests pay for a real install?

Pick: four tests, five installs, all in `hooks:selftest`. The fork's "18 files" is wrong.

| Code | Test | Builds | Limit | Kept reds since 11-21 |
|---|---|---|---|---|
| T1 | `capture-review.test.ts` "satellite record keeps the prior fixture when the verifier exits nonzero" | 1 `createReplayConsumer` (`:42`, `:66`) | 300 s | 19, all timeouts |
| T2 | `capture-failure-mode.test.ts` "capture-verify.ts --case record keeps failure evidence at caller and default holders" | 2 at once, clean tree only (`:403-440`, `capture-verify.ts:109`) | 480 s | 0 (last red 11-05, no timeout) |
| T3 | `satellite-live-replay-cases.test.ts` "print-plan builds the recorded research inputs before planning" | 1 (`:120`, `run-satellite-live-replay.ts:2451`) | 300 s | 3, all timeouts, all 11-22 |
| T4 | `driver-failure-mode.test.ts` "run-batch-lane-trace: claude failure keeps the caller-named debug root" | 1 `bun install --silent` in a `cp -a .claude` copy (`run-batch-lane-trace.ts:426`) | 300 s | 0 |

Not paying: `satellite-replay-consumer.test.ts` (scratch source, `bun` shim on `PATH`), the four recorder tests (`mock.module` stubs), `capture-failure-layouts`, `capture-local-staging`, `capture-ecommerce` (hand-built consumers). `run-satellite-update-replay.test.ts` does real installs but no `package.json` script runs it.

Evidence:
- better-than-training, source read 2026-11-23: the cited lines. Lane: `package.json:8`, `:193`, `:200`.
- practitioner, 900 kept merge logs parsed 2026-11-23: red counts above.

## Q2. Is the real install the property under test?

Pick: incidental in all four. Each needs `node_modules` only because consumer scripts import `js-yaml` and `ajv`.

- T1 proves driver order: a failed verifier stops before the fixture copy (`capture-review.ts:438-441` before `:578-580`).
- T2 proves cleanup: evidence kept, `consumer/node_modules` and trust entries removed. It asserts the folder is gone, not that an install filled it.
- T3 proves `printPlan` order and that the scratch consumer is released (`:126-129`).
- T4 proves the caller-named debug root is kept.

What the install costs (practitioner, probe 2026-11-23): one consumer is `git archive` 0.2 s, `tar` 0.08 s, `bun install --frozen-lockfile` 0.5 s alone. It writes 71,728 files and 1.5 GB of `node_modules` as copies, because the cache is on disk and the run folder is tmpfs. Five installs are 7.5 GB and about 359,000 files per verify.

The install is the part that grows under load (practitioner, 2026-11-23):

| Test | Alone today | At merge, kept logs to 11-23 01:13Z | Ratio |
|---|---|---|---|
| T1 | 3.3 s | 88-169 s daily median | 27-50x |
| T3 | 3.8 s | 76-157 s | 20-40x |
| `fixture-weave-recorder-repair.test.ts`, same driver chain on a linked consumer with no install (`:61-71`) | 2.3 s mean per test | 7.7-10.3 s | 3-4x |

## Q3. What is the smallest removal that ends their load reds?

Pick O1: no leaf yet. Measure on HEAD first, with the removal order fixed now.

Reason: no kept log shows a load red of T1-T4 on HEAD.
- Kept merge logs end at 2026-11-23T01:13Z. The RAM run folder deployed about 09:05Z (akrogon release `814a2387`) and 18669087e4 landed 10:25Z. Twelve merge verifies ran after 01:13Z (ten green, two red). None has a log.
- T1's 19 reds: 16 on 11-21 at a 120 s limit that no longer exists, 3 on 11-22 at 300 s in logs with 14, 15 and 16 other failures. Those three are host events, not this test's cost.
- T2 and T4 have no load red in about 870 kept runs each.
- verify-load's leaf removes the lane's largest member, the nested rerun with its checkout copy (157 s median).
- Signpost 6a: chart only structural causes found on HEAD.

Cost: one free probe and a read of the next merges. No code.

Measure:
- P-lane (door, free, local): one `bun run hooks:selftest` on HEAD after verify-load's leaf, reading T1-T4 durations. The `satellite-live-replay-cases.test.ts:130-132` comment says the install already cost 60 s with selftest alone, so a lane run shows the lane's own share.
- T1-T4 durations and reds in the following merge logs.

Removal order if T1 or T3 still exceeds the lane default (30 s) or goes red:
1. Delete T3. `--print-plan` records no evidence, and the scripts it orders have their own suites. The door reads the body against its owning leaf brief first.
2. T1: the preload already replaces `createReplayConsumer` (`:40-43`). It returns a linked consumer in the shape `fixture-weave-recorder-repair.test.ts:61-71` uses, and the 300 s limit and its comment go.
3. T2 and T4 stay. They have no load red.

If all four fit the lane default at merge, the leaf instead deletes the four raised limits (300 s, 480 s) and their load comments. Signpost 5a: a raised limit is never a fix.

Rejected:
- O2, swap the builders now. No red on HEAD supports it, and T2 and T3 spawn drivers with no preload, so it adds two.
- O3, `createReplayConsumer` links `node_modules` or takes a skip-install option. Paid captures and live replays run real builds in the consumer and record `tracked_bytes` from a real frozen install. A test-only option in product code.
- O4, one shared consumer per verify. Needs a cross-process lock and a cache keyed by revision under `--isolate --parallel=8`. It adds a stale-cache failure class.
- O5, `--backend=symlink` on the install. It changes what paid recordings run against, and consumer writes into a package would land in the shared cache. Unmeasured.
- O6, raise or keep raising limits. 30 s to 120 s to 300 s in three days (36ff9651e0, 3c62efc4f6) is the growth path 5a ends.

Evidence:
- practitioner, `issues/verify-runs.jsonl` and log parse 2026-11-23: durations, dates and the 12 unlogged verifies.
- practitioner, per-day pass medians: T1 88 s (11-21), 147 s (11-22), 169 s (11-23 early). T2 75, 115, 153 s. T3 84, 138, 157 s. `hooks:selftest` green median 175, 255, 304 s.
- better-than-training, `git log` 2026-11-23: 18669087e4 touched three files and left these four limits.
- operator, signposts 5a and 6a, 2026-11-23.

Pitfalls:
- R1. The measure cannot be read: merge logs are not kept (U1). Removed by a named operator step that keeps them, or by the door copying each verify log before its leaf closes.
- R2. P-lane understates merge load. Removed by reading the merge logs as well. P-lane only sets the lane's own floor.
- R3. A linked consumer runs working-tree `.claude` instead of the HEAD archive, and a consumer write under `.claude` lands in the checkout. Removed by a leaf done-criterion: T1 passes under `run-with-checkout-guard.ts` with the checkout unchanged.
- R4. Deleting T3 drops the only test of print-plan cleanup. Removed by the door's pre-cut read.
- R5. Deleting limits on a thin margin makes a flaky test. Removed by cutting that leaf only when the slowest measured merge run sits well under 30 s. The door judges the margin.
- R6. The "alone" times were taken at load 27-37. They are upper bounds. No step needed.

## Questions the fork does not ask

- U1. Every merge verify log since 2026-11-23T01:13Z is gone, green and red. Closed leaves' `implementation/` folders hold no `check-verify-*.log` and no `evidence.tar.zst` (`site-review-rerecord-by-unit`, `review-by-template`). This is wider than verify-load Q5 seed 1, and verify-load's Off route M1 and M2 depend on these logs.
- U2. T2 tests a different property on a dirty checkout (`:413-419`, refusal only). No record says which branch ran at merge. Its 75-153 s merge medians suggest the clean branch.
- U3. `run-effort-guard-live` (`driver-failure-mode.test.ts:237`, `:274`) copies `.claude` and `integrations` once per run with no install. It has 8 kept reds on 11-22 and an 82-144 s daily median. It is the same class as this fork, a checkout copy under a 300 s limit, but outside the fork's "real install" wording.
- U4. All of T1-T3 and the selftest lane slowed about 2x between 11-21 and 11-22 with no change to them. The cause is not identified.
- U5. `run-satellite-update-replay.test.ts`, `run-satellite-cadence-capture.test.ts` and `missing-blepsis-replay.test.ts` appear in no `package.json` script (grep only, low confidence).

Scratch: parse scripts and small outputs are kept at `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/028a8117-ef1a-4978-845f-99517161e0a3/scratchpad/logmine/`. The 440 MB pass table was removed and `04_parse.py` rebuilds it.
