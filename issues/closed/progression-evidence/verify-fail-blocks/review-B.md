# Review B: verify-fail-blocks

Date: 2026-10-27. Phase: check.review. Verdict: **fix**.

Base: `8d960a4616dfd261e9e10b00b35160f2b9133134`.
Reviewed head: `f15307e2910aa02267d049be0f8775857d5cd2d8`.
Reviewed the complete seven-file diff against brief, design, plan and implementation report. No peer review read, no code changed and no commits made.

## Fix

### F1: The live receipt now claims an instruction hash its recorded run never used

Location: `.claude/workflow/scripts/fixtures/gate-run-receipts/receipt.json:123`.

Real source: the committed live receipt from `2026-10-08T00:14:26.808Z`, revision `efe5dad5e4f46eafe1f5cd146c7367ecca1b034a`, session `7f72f25e-e5c9-4de1-a070-c7c429810e05`, consumed by `check-gate-run-receipts.ts`. The capture script computes `epilogue_sha256` from the instructions copied into that run's consumer (`run-gate-receipts-live.ts:384,478`). Its lines 83–85 explicitly say an epilogue edit must trip `epilogue-changed` and force a re-record. The checker enforces this at `check-gate-run-receipts.ts:116`.

This diff replaces only the recorded hash with the current instruction hash. The source revision, date, transcript and recorded outputs remain unchanged. Reading the instructions at the receipt's own source revision gives:

```text
recorded source epilogue: d1c34cc459ca0034f53b3d59ead647dca1c2d79a79dd8154163f9d292fd873a5
current epilogue:         958d5c5c2d4547b9abd8920d5db25f165e2969534acbde81eb1955225fe6be4d
receipt epilogue:         958d5c5c2d4547b9abd8920d5db25f165e2969534acbde81eb1955225fe6be4d
receipt_matches_recorded_source: False
```

Consequence today: the real receipt checker returns `{"pass":true}` for a recording made with different model instructions, bypassing its stale-input refusal. The green `gate-receipts` result cited by the report therefore cannot establish the receipt's claimed provenance. This is a material verification defect, independent of the earlier design disagreement about whether criteria 1–4 need a new model run.

Contract hit: the standing design's recorded-output rule requires recordings to be re-recorded, never hand-patched, and treats changed model-facing instructions as changed input. The review rule also requires a real source or brief outcome that contradicts an old fixture expectation before changing it. Plan D5 and its Test-Change citation explain the edit but do not make the historical hash false or supply replacement evidence.

Required correction: preserve truthful recording provenance and reconcile this replay's proof contract with the locked no-model design. Recomputing a historical capture hash is not a valid correction. This concerns an existing fixture expectation and plan D5, so the repair seat should hand it to A under the test-expectation/proof-correction exception. No paid call was attempted or authorized in this review.

Evidence read back with `akrogon log`:

- `check review-B-pin-provenance: 0 implementation/check-review-B-pin-provenance-1793135143341-1783679.log` compares the exact source-revision and current epilogue bytes using the capture/checker extraction boundary.
- `check review-B-receipt-contract: 0 implementation/check-review-B-receipt-contract-1793135110523-1772679.log` traces capture, receipt fields and the re-record contract.
- `check gate-receipts: 0 implementation/check-gate-receipts-1793134818914-1698548.log` contains the checker’s false-current-provenance green result. The checker and receipt have no subsequent content changes at the reviewed head.

## Verification and criteria

The four planned proof files were run after their latest test changes, using the plan's commands, arguments and scope. Their saved logs were read back. No planned test, runner configuration or assertion was removed or disabled.

| Proof | Saved result | Evidence under implementation/ |
|---|---|---|
| C1 adapter CLI | 28 pass, 0 fail | `check-gate-repairs-adapter-1793134969447-1730914.log` |
| Existing split callers | 4 pass, 0 fail | `check-foundation-split-acceptance-1793134973238-1732404.log` |
| C2/C3 real hooks and advance CLI | 41 pass, 0 fail | `check-phase-advance-replays-1793134987178-1732887.log` |
| C4 instruction pins | 3 pass, 0 fail | `check-verify-fail-blocks-1793134972064-1732335.log` |
| Configured cheap check | exit 0 | `check-cheap-1793135023241-1744043.log` |

The saved `akrogon verify` record `c6624a3e-7f22-4311-8804-cfb291904cf4` binds the configured cheap command to the reviewed head, tree `8e9cd1ba7e23d6bba9644aadca549dc4dbeea214`, and the reviewed base. Read through `check review-B-verify-receipt: 0 implementation/check-review-B-verify-receipt-1793135157199-1786920.log`.

The red-before adapter log `implementation/check-plan-red-adapter-1793134410860-1601946.log` shows 26 passing existing cases and the two new cases failing on unconditional directory output. The plan and report also record the reverted route-table deliberate break. C2/C3 intentionally exercise unchanged consumers and pass before the product change under the binding design.

Code tracing confirms `run-dir` uses `resolveHandoffPhaseDetailed`, which reads the selected effective phases, and chooses solely on `repairs_with`. Unresolved phases fail loudly. Existing directory precedence and emit/write-findings route validation remain intact. The actual test-verify instructions state both branches correctly, satisfying C4 by review as well as the saved pins. No additional product defect found.

## Test-Change trailers

Target for inspection: the recorded base through HEAD. Path classification checked against installed `src/test-files.ts`, including the receipt under `fixtures/`.

`a80dff02ea57005ab364654b427217c0d9ccd3d1` contains these trailers:

- `.claude/hooks/tests/verify-fail-blocks.test.ts`: new C4 instruction pins. Matches C4.
- `.claude/hooks/tests/gate-repairs-adapter.test.ts`: C1 cases, resolution fields and blueprint state fixtures. Matches D1/D2/D6. Existing output expectations are preserved.
- `.claude/hooks/tests/phase-advance-replays.test.ts`: new C2/C3 cases and fixture. Matches those criteria and preserves existing assertions.
- `.claude/hooks/tests/foundation-split-acceptance.test.ts`: resolution-capable handoffs and state. Matches D6 and preserves the split-lane expectations.

`a11dd6988f5634832e6b7f75fdfaa9904b0c3095` has no Test-Change trailer. `f15307e2910aa02267d049be0f8775857d5cd2d8` adds trailers citing D6 for foundation-split-acceptance, D1/D2/D6 for gate-repairs-adapter, C2/C3 for phase-advance-replays, and D5 for `receipt.json`. The first three repeat supported citations. The receipt citation is insufficient for the historical expectation change, as F1 explains.

## Documentation and scope

Opened `docs/reference-index.md`, the linked Skills/Hooks/Workflow area pages, the affected `test-verify/SKILL.md`, the parallel repair-lane contract and the receipt capture/checker source. The changed instruction page accurately describes the new product behavior. No AREA.md changes or deletions require a path inventory. No lesson removals occur in the diff.

No operator-only action and no Nit recorded. Inspection commands that encountered nonexistent guessed paths were file lookup errors, not failing tests or configured checks. Existing green proofs were reused because no code changed during review.

## 2026-10-27 check.repair

Reviewed both initial reviews at `f15307e2910aa02267d049be0f8775857d5cd2d8`. A reports no Fixes and one deferred fixture-cleanup Nit (A-N1). B-F1 is the only Fix. It remains supported by the unchanged receipt and capture/checker contracts.

No Fix falls within B's repair authority. No code, tests, plan or design changed, no commits created and no live action attempted. The reviewed head and clean worktree are unchanged, so the earlier criterion proofs and configured verification evidence remain applicable to their original scope. They do not resolve F1. No checks were rerun for this handoff.

Evidence read back with `akrogon log`: `check repair-B-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/verify-fail-blocks/implementation/check-repair-B-context-1793135239723-1807827.log` confirms the unchanged head, clean worktree, current receipt hash and existing stale-instruction refusal.

### Handed to A

- B-F1: Correct the historical receipt's provenance and plan D5's proof treatment. This is a correction of an existing fixture expectation, explicitly excluded from B's repair authority. The existing tools are `run-gate-receipts-live.ts` and `check-gate-run-receipts.ts`. The recording is from the old epilogue, while its edited hash claims the new one. Preserve truthful capture metadata and reconcile the existing replay contract with the locked no-model design. This handoff does not authorize a fresh model call or relax any criterion.

## 2026-10-27 check.review after check.fix

Verdict: **nits**. B-F1 resolved. No open Fix or operator action.

Prior reviewed range: `8d960a4616dfd261e9e10b00b35160f2b9133134..f15307e2910aa02267d049be0f8775857d5cd2d8`.
Handed-off base: `ab3d72c2018bd13761f1ab8038ed583fd93544d3`.
Reviewed head: `513fb7862225650e7879a33d896a02d781493cbe`.

Computed the required range-diff independently. The three original commits are unchanged after rebase. Only `a361b60d911e4a0a13f5641fe5442b262403dcd7` and `513fb7862225650e7879a33d896a02d781493cbe` are added, and only their four-file repair diff was reviewed. No conflicts or changed original commits appeared. Evidence read back: `check recheck-B-range: 0 implementation/check-recheck-B-range-1793135604994-2004239.log` and `check recheck-B-repair-diff: 0 implementation/check-recheck-B-repair-diff-1793135605144-2004449.log`.

### F1 disposition

The receipt is restored byte-for-byte to its original recorded hash. The new provenance assertion catches the original defect: A's saved red run has two passing tests and the new hash comparison failing; the final run has all three passing. The separate sidecar now explicitly records the live-versus-recorded instruction difference and its reason instead of changing capture metadata. The checker accepts that declared hash and still rejects an unmatched hash. This reconciles the existing downstream replay with plan D5's corrected treatment and the locked no-model design. It does not establish that a model followed the new instructions, and this review does not claim that evidence.

Read back with `akrogon log`:

- `check fix-B-F1-repro: 1 implementation/check-fix-B-F1-repro-1793135466382-1958274.log`.
- `check fix-B-F1-green: 0 implementation/check-fix-B-F1-green-1793135512678-1974097.log`.

All original proof commands were rerun after the rebase and repair, without filters or disabled cases. Current logs read back: `check-gate-repairs-adapter-1793135515671-1975032.log` (28 pass), `check-foundation-split-acceptance-1793135519297-1977479.log` (4 pass), `check-verify-fail-blocks-1793135517893-1977366.log` (3 pass), and `check-phase-advance-replays-1793135534009-1978863.log` (41 pass), all under `implementation/`.

The current configured verification is also complete: saved record `b05ba268-3473-4692-904d-51438a2a09b8` names this head, tree `0384d6833dec09ec1475134d0e5ee96a8448ddcc`, and the handed-off base. Its kept cheap log is `implementation/check-cheap-1793135570412-1992601.log`. No configured check failure remains. A's report retains an old proofs heading but the current runs and head-bound receipt supply the evidence. No additional full verification was needed in review.

### N1: The new provenance assertion requires the historical Git object

Location: `.claude/hooks/tests/gate-receipts-live-replay.test.ts:92`.

Concern: the new test runs `git show <receipt.source_revision>:...` against the executing checkout. A checkout without the historical object cannot run this assertion. The existing replay itself supports missing source objects, and `createReplayConsumer` creates an archive followed by a fresh `git init` (`satellite-replay-consumer.ts:191–195`).

Diagnostic reproduction: run this test file with `GIT_DIR` pointing to a temporary empty repository, the same technique the existing provenance test uses. The two replay cases pass, while the new assertion fails with Git exit 128. Evidence read back: `check recheck-B-no-source-object: 1 implementation/check-recheck-B-no-source-object-1793135664987-2012780.log`. Dependency setup completed first through `check recheck-B-setup: 0 implementation/check-recheck-B-setup-1793135663972-2012624.log`. Temporary fixture cleanup ran on the failing exit.

Deferred because no required check or done-criterion runs the entire test file in a history-free checkout. The configured checkout has the object, all planned proofs pass, and the actual checker still works without it. The diagnostic does not establish a failing real build. Promote only when an actual supported build or test invocation requires running this assertion without the original history. No new test or issue is requested. The reusable judgment is recorded in the registered checkout's `learnings/history/2026-10-27-provenance-test-execution-scope.md` and active list, left uncommitted for the operator.

### Repair trailers and documentation

`a361b60d9` adds `Test-Change: .claude/hooks/tests/gate-receipts-live-replay.test.ts` citing B-F1's corrupted recorded hash. This is a valid new regression assertion with recorded red/green evidence, subject to N1's execution limitation. `513fb7862` adds trailers for `receipt.json` (restore the original capture per B-F1) and the new `receipt.epilogue-drift.json` (declare the instruction difference). Both cite the actual repair. The rebased original trailers retain the judgments above, with the receipt re-pin superseded by the repair.

Opened the affected checker contract, capture script, sidecar, reference index and testing guide. No AREA.md changed. The human-facing test-verify behavior is unchanged by this repair. No code or tests were changed or committed during this re-check.

## 2026-10-28 merge: red verification, return to check.fix

Attempt: `761c0435-fbce-4e8e-bd5c-ade6e3d5aa39`.
Rebase target / rejected run base: `3dacef9c6a68cc8f328958cf665dfd3fa90596f2`.
Rejected tested head / applied top: `cd80bd27ed5088b318b7e3743e9bc94f9e0c0110`.
Rejected tree: `f54ea5348f15d34cc0540166091147938c467d60`.
Run: `59efd2a5-ece2-482d-b87c-43d2180cb906`.

The command applied the rebase before handing this attempt to B with `wake=red`. HEAD matches the handed-off top and the worktree is clean. Independently computed range-diff from the last reviewed range `ab3d72c2018bd13761f1ab8038ed583fd93544d3..513fb7862225650e7879a33d896a02d781493cbe` to `3dacef9c6a68cc8f328958cf665dfd3fa90596f2..cd80bd27ed5088b318b7e3743e9bc94f9e0c0110` shows all five commits unchanged in content. No conflicts or merge repairs were performed.

Verification was invoked as `akrogon verify --attempt 761c0435-fbce-4e8e-bd5c-ade6e3d5aa39`. The configured failing command, exactly as recorded, is `bun run framework:verify` (exit 1). Its failing unit is `hooks:selftest`, whose package invocation is:

```text
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests
```

The completed hook run reports 4601 passing tests and one failure:

```text
(fail) scratch-root inventory > no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout
checkout-write .claude/hooks/tests/gate-repairs-adapter.test.ts:47
checkout-write .claude/hooks/tests/gate-repairs-adapter.test.ts:48
checkout-write .claude/hooks/tests/gate-repairs-adapter.test.ts:758
```

### F2: Criterion-1 blueprint fixture violates the checkout isolation guard

Source: the real configured merge verification expands `hooks:selftest`, whose scratch-root inventory scans this leaf's `gate-repairs-adapter.test.ts`. The leaf sets `VFB_BLUEPRINT_ABS` from the real `repoRoot`, writes `test-vfb-gate.md` there at module load, then removes it in `afterAll`. The scratch `.claude` symlink points into the same source tree. All three offending sites were added by this leaf and are named by the failing guard.

Consequence today: configured merge verification exits 1 and the leaf cannot land. Those writes also expose the checkout to parallel test lanes, the precise failure class the inventory guard prevents. This promotes A's earlier fixture-isolation Nit into a blocking defect on concrete merge evidence. B's separate provenance/history Nit remains nonblocking.

Required repair: isolate the criterion-1 blueprint fixture under the test's temporary root, preserving the existing phase-resolution cases and output assertions. Keep the checkout-write guard and its expectation intact. This requires test fixture setup changes rather than a mechanical merge repair, so A owns the correction through `check.fix`.

For A's required red-before reproduction on this rejected head, use the narrow failing boundary through run-check, not the whole merge suite:

```text
akrogon run-check --name merge-F2-repro -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/scratch-root-inventory.test.ts
```

That narrow command is the handoff recommendation, not a run B performed. A must record its red result before the repair and its green result after, then rerun the affected adapter criterion proof and required verification with the recorded arguments, base and head in the implementation report.

Evidence read with `akrogon log`:

- `check verify: 1 implementation/check-verify-1793151297856-930818.log`: complete rejected merge run, failing named test and sites, and final `framework:verify:core` / `framework:verify` exit 1. The hook unit took 72.58 seconds, while the longest rest group took 1218.32 seconds.
- `check merge-B-red-context: 0 implementation/check-merge-B-red-context-1793151325150-1222388.log`: run metadata, head and scoped diff.
- `check merge-B-red-cause: 1 implementation/check-merge-B-red-cause-1793151349071-1222872.log`: source trace and unchanged range-diff. Its inspection exit 1 comes from a final no-match documentation search, not an additional failing test.

No unchanged retry or known-red run is appropriate: the failed guard directly names writes in this leaf's diff. No base-red issue was filed. No code or test expectation changed, no commit was made, and no push or completion call was attempted. Return this held attempt to `check.fix` under the merge skill's red-check ending.

## 2026-10-28 check.review after F2 repair

Verdict: **nits**. F1 and F2 are resolved. No new Fix or operator action.

Base: `3dacef9c6a68cc8f328958cf665dfd3fa90596f2`.
Prior reviewed / rejected head: `cd80bd27ed5088b318b7e3743e9bc94f9e0c0110`.
Reviewed head: `845c0eec84376e1a15975e2d7e06d8d886ce28b4`.

Reviewed only the one-commit, one-file repair `cd80bd27e..845c0eec8`. No additional rebase occurred: the prior head is the current head's parent and merge-base. The repair moves the decoy blueprint, its manifest, state and handoff into a unique `os.tmpdir()` repository. The subprocess still runs the real adapter CLI, with both root environment variables and cwd bound to that repository. Cleanup removes that temporary root. All test assertions remain unchanged, and the scratch-root guard was not modified. The original checkout blueprint fixture is absent and the worktree is clean.

F2's cause is removed rather than hidden from the guard. A's earlier fixture-isolation Nit is also resolved. The existing B-N1 about historical Git object availability remains deferred on the same evidence and promotion condition. Its reusable lesson was already recorded, so no duplicate lesson or new issue was added.

### Required evidence after the red merge

The implementation report records the rejected full command and failing output/sites, rejected base/head, narrow reproducer, repair commit and green rerun. Read back the kept logs with `akrogon log`:

- `check merge-F2-repro: 1 implementation/check-merge-F2-repro-1793151557617-1356845.log`: the narrow `bun test --isolate ./.claude/hooks/tests/scratch-root-inventory.test.ts` run on the rejected head names the same three checkout writes. Four cases pass and the real inventory case fails.
- `check merge-F2-green: 0 implementation/check-merge-F2-green-1793151585177-1365877.log`: the same inventory boundary runs all five cases green after repair. This is a fixture repair, not a proof-command correction.
- `check gate-repairs-adapter: 0 implementation/check-gate-repairs-adapter-1793151588024-1367007.log`: all 28 cases pass, including C1's route-table decoy in the new isolated root.

The other planned proofs were also rerun, without changing their cases or assertions: `check-verify-fail-blocks-1793151602566-1373798.log` (3 pass), `check-foundation-split-acceptance-1793151603829-1373867.log` (4 pass), and `check-phase-advance-replays-1793151618463-1375886.log` (41 pass). The receipt regression file remains green in `check-fix-B-F1-green-1793151619420-1381056.log` (3 pass). All are under `implementation/` and were read back.

Leaf verification record `95487a08-7129-4931-bac4-ed586fcf492c` binds configured `bun run framework:verify:cheap` to the reviewed head, tree `25dd63a594ce7dc89ea386c00ee557bf7ea5f26f`, and the unchanged base. Its saved green log is `implementation/check-cheap-1793151657883-1392184.log`. This is leaf verification plus the narrow regression proof. The complete merge suite will run again in merge.

### Trailer, scope and final checks

The sole new trailer is `Test-Change: .claude/hooks/tests/gate-repairs-adapter.test.ts — replaces the in-checkout fixture write with an isolated temp repo root per review B-F2; assertions unchanged`. Its cited source is the real rejected merge run, and the diff confirms the claim. No planned proof was skipped, filtered or disabled.

Opened the Hooks area contract and scratch helper before tracing the repair. No documented product behavior changed. No AREA.md changed, no lesson line was removed, and no new review scope was opened. No code edits, commits or additional proof runs were needed in B's re-check.

Read-back inspection receipts: `check recheck-B-F2-diff: 0 implementation/check-recheck-B-F2-diff-1793151695824-1406355.log`, `check recheck-B-F2-receipt: 0 implementation/check-recheck-B-F2-receipt-1793151713763-1407414.log`, and `check recheck-B-F2-final-evidence: 0 implementation/check-recheck-B-F2-final-evidence-1793151734777-1408397.log`.
