# Design: checkout-snapshot-scope

## Binding decisions, verbatim

From issues/chart/verify-red-tests/forks/test-scope.md, Taken (A's pick under full autopilot, 2026-11-20, not operator words), Q1:

- Q1 1a. Remove the per-case whole-checkout snapshot and its assertion in `driver-failure-mode.test.ts` (the `expectNoNewEntries` sites), `recorder-proof-isolation.test.ts` (its `expectNoNewEntries` site) and `capture-failure-mode.test.ts` (the default `gitWatch` in its case runner; `dirWatch` cases stay). Every other assertion stays: owned scratch, caller-retained state, receipts, failure evidence, consumer links, released locks, no default roots in TMPDIR. Leaks into the checkout stay the job of `run-with-checkout-guard.ts` around `hooks:selftest`. Reason: the suite guard already catches what the per-case snapshot claims to catch (B D1, D R1); removing over adding (signposts 3a bounded by 4a). Rejected 1b: repeats the guard and misses writes through linked symlinks (B rebuttal); rejected 1c: keeps the false check.
  - Contract (D R2, B F2): a whole-suite run needs a checkout with no other writer; merge verify has one in its verify worktree. A foreign change still present when the guard takes its final snapshot fails the suite, by design; the guard is not changed by this chart.
  - Residual (D D1, B F1): `capture-failure-mode.test.ts` `runCapturePair` samples `worktreeDirty` before the driver's own dirty check, so an untracked writer during that case can still flip the asserted branch; that read is the driver's product behavior and stays. Recorded, not fixed here.
  - Proof: (i) `driver-failure-mode.test.ts` and `recorder-proof-isolation.test.ts` pass while a concurrent process creates and removes untracked and ignored files in the checkout; `capture-failure-mode.test.ts` passes while a concurrent process writes an ignored path; the unmodified files fail under the same writers. (ii) `run-with-checkout-guard.test.ts`, which already holds the planted tracked, untracked, `.spec` and ignored write cases, passes (D C1).
  - Rejected: B's held-sentinel harness for `capture-failure-mode` (adds test machinery for a residual this chart does not own).

Binding avoidance mechanisms: the two-level proof (file-level writers, suite-level existing guard test); no hand-edited digests; staleness read by hash at re-record planning.

Session signposts (issues/chart/verify-red-tests/forks/signposts.md, Taken, A's picks): 3a bounded by 4a (a check is kept only when nothing else catches that failure); 5a (recordings and synthetic fixtures, no paid run); 6a (no consumer edit).

Exclusion: Q2 (the internal-gate-function drift lane) belongs to leaf gate-drift-recorded-pin, not here.

/home/ivan/.akrogon/releases/7c6ab78339102109625966100b2c0454bc6ae6cf/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: no new test file and no new machinery; the leaf removes assertions and proves the removal with the files themselves run under a concurrent writer (an own-test run recorded in the report) and with the existing guard test. The concurrent writer is a throwaway shell loop the implementer runs beside the test and stops afterwards; it is evidence, not a committed test. A bug fix shows its failure before and passing after: criteria 1 and 2 run the base files under the same writer. No model or outside call.

## Leaf architecture

- Owned surfaces: `.claude/hooks/tests/driver-failure-mode.test.ts` (`gitStatus`, `expectNoNewEntries` and their call sites, header comment line "Every case asserts git status --porcelain --ignored is unchanged"), `.claude/hooks/tests/recorder-proof-isolation.test.ts` (its `gitStatus`, `expectNoNewEntries` and call site), `.claude/hooks/tests/capture-failure-mode.test.ts` (`gitWatch`, the `gitWatch` default of `watch` in the case runner, so `expectNoNew` runs only for a caller-passed watch; `PairOptions.statusBefore` stays because the `dirWatch` witness passes it (D), the header lines claiming the checkout must not gain an entry). `dirWatch` and its cases stay.
- Consumer relying on the removed state: none in product code; the suite guard `snapshotCheckout`/`diffCheckouts` in `.claude/hooks/scripts/run-with-checkout-guard.ts` keeps the checkout-leak property for `hooks:selftest`.
- Exclusions: `run-with-checkout-guard.ts` is not changed (Taken contract). The `worktreeDirty` sample in `capture-failure-mode.test.ts` `runCapturePair` and the driver's own dirty check in `createReplayConsumer` stay (Taken residual).
- Fact (B,D): the capture driver's dirty check is `createReplayConsumer` in `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (reached from `prepareConsumer` in `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts`), running `git status --porcelain` without `--ignored`, like `worktreeDirty`; an ignored-path writer cannot flip the asserted branch, which is why criterion 2 uses one.
- Writer visibility (B,D): `git status --porcelain --ignored` prints one line for a whole untracked or ignored directory, so a file inside an already-listed directory adds no line, and a create-and-remove loop can be empty when the snapshot is read; the negative controls therefore plant new root-level paths held through the final read.
- Open for the plan: whether `gitStatus` in each file has another caller after the removal; delete it only when none remains.
