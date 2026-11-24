# replay-consumer-cost merged notes (A, B, C), 2026-11-23, HEAD cd021adb3d

Sources: slots/replay-cost-A.md, -B.md, -C.md, written blind.

## Inventory

- Three merge-verify tests run a real `createReplayConsumer` with `bun install --frozen-lockfile`, four installs per clean verify, all in `hooks:selftest` (B,C):
  - T1 `capture-review.test.ts` "satellite record keeps the prior fixture when the verifier exits nonzero", 1 install, 300 s limit (A,B,C).
  - T2 `capture-failure-mode.test.ts:403-440` "capture-verify.ts --case record keeps failure evidence at caller and default holders", 2 installs at once on a clean tree, 480 s limit (B,C).
  - T3 `satellite-live-replay-cases.test.ts:118-133` "print-plan builds the recorded research inputs before planning", 1 install, 300 s limit (B,C).
- Not paying: `satellite-replay-consumer.test.ts` (bun shim), the four recorder tests (mocked builder), `capture-failure-layouts.test.ts` (in-process fake consumer) (B,C; A wrongly listed layouts). B's T4 (`driver-failure-mode.test.ts` batch-lane case) shims bun (`STUB_BUN_OK`, `:191-197`), so it pays no install (C, confirmed by A). The "18 files" in the fork question is wrong (B,C).
- Installs that are the property under test stay: `fixture-install.test.ts`, `client-handover.test.ts:308`, `test:factory-update` (C).

## Is the install the property?

- Incidental in T1, T2, T3 (A,B,C). T1 proves driver order (`capture-review.ts:438-441` before `:578-580`). T2 proves failure evidence kept and consumer and trust entries cleaned. T3 proves `printPlan` order and scratch release (B,C).
- Cost on HEAD (B probe): one install writes 71,728 files and 1.5 GB of `node_modules` as copies (disk cache, tmpfs run folder), so four installs put about 6 GB and 287,000 files into RAM per verify. Install alone is 0.5 s. At merge T1 ran 27-50x its alone time, while a linked-consumer test of the same driver chain ran 3-4x (B).

## Options

- O1 Remove the four incidental installs now (C), with existing seams:
  - T1: the preload already wraps `createReplayConsumer` (`:40-43`), so it returns a linked consumer: a real `consumer/.claude` with read-only child links, linked `node_modules` and `package.json`, trust accepted in the scratch home, env from `process.env`. This is the shape of `fixture-weave-recorder-repair.test.ts:61-71` (B,C).
  - T2: a `bun` shim in the test's existing `scratch/bin` that exits 0 on `install` and execs `process.execPath` otherwise (`driver-failure-mode.test.ts:47,136` pattern). `git archive`, `tar`, trust and cleanup stay real (C).
  - T3: delete it after the door reads its body against its owning leaf brief, since `--print-plan` records no evidence and the scripts it orders have their own suites (B), or mock `createReplayConsumer` by preload as T1 (C option b). C prefers changing `--print-plan` in product code to a linked consumer (C option a).
  - Cost: about 40 lines, no new helper or test (C).
- O2 No leaf yet. Measure on HEAD first (B): no kept log shows a T1-T3 red on HEAD, merge logs end 2026-11-23T01:13Z, T1's 19 reds were 16 at a 120 s limit that no longer exists and 3 inside host events. Removal order fixed now if they still exceed 30 s: delete T3, linked consumer for T1, keep T2. B also proposes the same leaf delete the raised limits if the tests fit 30 s.
- O3 In-process proof on capture-shared functions, deleting the driver spawns (A), with precedent cfc9a1aeed (two `capture-failure-mode` witnesses moved in-process, spawn delta 0). B and C keep the driver run and change only how the consumer is built.
- Rejected by all who weighed them: a shared consumer cache across files (A,B,C: cross-process lock, staleness rule under `--isolate --parallel=8`), a skip-install option or `--backend=symlink` in `createReplayConsumer` (B: product option for tests, changes paid recordings), a blanket `exit 0` bun shim for T1 or T3 (A,C: consumer scripts import packages), raising limits (A,B,C).

## Differ

- Timing: O1 now (C) versus O2 measure first (B). The install's RAM and file cost is structural and measured on HEAD (B's own probe). The red link on HEAD is unmeasured.
- T3: delete (B) versus mock (C option b) versus product change (C option a).
- Raised limits (300 s, 480 s): delete in the leaf if measured runs fit 30 s (B), restore once measured (C), untouched (A).

## Pitfalls

- A linked `.claude` lets a consumer write land in the checkout (`capture-review.ts:479` `mergeAvailableModels` writes `consumer/.claude/settings.local.json`). Removed by a real `consumer/.claude` folder with read-only child links and a done-criterion: T1 passes under `run-with-checkout-guard.ts` with `git status --porcelain` unchanged (B,C).
- The T2 shim could hide a future pre-session `bun` call. Removed by shimming only `install` and exec'ing the real bun otherwise (C).
- No merge-verify test then runs a real full-lockfile install inside `createReplayConsumer`. `satellite-replay-consumer.test.ts:217` pins the `install --frozen-lockfile` call, and every paid capture runs the real build (A,C).
- Deleting T3 drops the only test of print-plan scratch release. Removed by the door's pre-cut read (B).
- Limits deleted on a thin margin make a flaky test (B R5).

## Questions the fork does not ask

- U1: every merge verify log since 2026-11-23T01:13Z is gone, green and red, wider than verify-load seed (1). verify-load's Off route M1 and M2 depend on these logs (B; C notes logs deleted on close, `b9fe5027`).
- Other checkout-copy load in the same lane: `run-effort-guard-live` (`driver-failure-mode.test.ts:237-307`, 15 reds, `cpSync` of `.claude` and `integrations` per run) and `fixture-weave-recorder-repair.test.ts` (26 reds at 30 s, per-test fixture copy and `git init`) (B U3, C 1-2).
- All of T1-T3 and the lane slowed about 2x between 11-21 and 11-22 with no change to them (B U4).
