# Slot B review

- Phase: `check.review`, 2026-12-01.
- Base: `01b06a57e2e2637d84465fdfa3e1c21bffc66176` (`origin/main`).
- Reviewed head: `bb4c753f47019ccb96349ceb1d8b1320ddfdb088`.
- Verdict: **fix**.

## Fix

**F1. An agreeing overlay can hide a conflicting saved workspace.** The documented resolver CLI accepts both `--existing-handoff` and `--overlay` on a retry. The base resolver produces a direct `dev-lens-connector` draft with `inputs.workspace: seo` when called with `--workspace seo`. Reusing that generated draft with `--workspace website` and an overlay carrying `inputs.workspace: website` throws `WORKSPACE_BINDING_CONFLICT` on the base, naming both values. The reviewed CLI exits 0 and returns `inputs.workspace: website`.

The base checked the existing value before applying overlay inputs. The reviewed code removes that check from `createDraftHandoff`. For this non-declaring receiver, `applyRemainingOverlayInputs` overwrites the saved value at `.claude/hooks/infrastructure/handoff-resolver.ts:1115`, before `applyWorkspaceBinding` checks the resulting value at lines 639–642. This breaks brief criterion 4 and the conflict refusal promised by `.claude/workflow/orchestrator/handoff-drafting.md:59`. Preserve the refusal when an overlay would replace a conflicting saved value, and add regression coverage for both sources on the same invocation. The current T-C4 tests each source separately.

Evidence: `check review-b-workspace-conflict-retry: 0 implementation/check-review-b-workspace-conflict-retry-1796120364941-2791667.log`. The probe loaded the base resolver source with the unchanged dependencies, generated the saved draft and confirmed the base refusal, then passed that draft through the reviewed CLI. Exit 0 means the probe completed and observed the regression.

## Verification

The report runs the four planned criterion commands with their named filters on the reviewed head. The kept logs show one pass each for C1 (go-live and real schema validation), C2 (direct Lens without a workspace key), C3 (prep write, provenance and report reconciliation), and C4 (one conflicting source per invocation). The file run includes the unchanged T4, T5 and overlay-conflict tests. The planning C3 red filter also matched T4, which passed. The planned green filter selects the intended C3 test, and the full file run exercises both. The test file and its runner configuration stayed unchanged after planning.

| Evidence | Kept log under `implementation/` |
|---|---|
| C1 base red and reviewed head green | `check-c1-go-live-schema-1796119717401-2713421.log`, `check-c1-go-live-schema-1796120103578-2754302.log` |
| C1 any-variant deliberate break red | `check-c1-go-live-mutation-anyvariant-1796119818612-2716703.log` |
| C2 base red and reviewed head green | `check-c2-lens-direct-1796119723873-2713818.log`, `check-c2-lens-direct-1796120107941-2755462.log` |
| C3 base provenance red, write-removal break red and reviewed head green | `check-c3-prep-write-1796119726711-2714048.log`, `check-c3-prep-write-mutation-1796119768220-2715356.log`, `check-c3-prep-write-1796120108302-2755640.log` |
| C4 agreement gate deliberate break red and reviewed head green for separate sources | `check-c4-conflict-mutation-1796119754175-2714894.log`, `check-c4-conflict-1796120108624-2755834.log` |
| Planned resolver file run, 147 passed and 0 failed | `check-resolver-file-green-1796120115280-2757125.log` |
| Reported green leaf verify on the reviewed head, with setup and cheap logs read back | `check-setup-1796120151273-2761423.log`, `check-cheap-1796120175761-2761423.log` |

The route scan uses the resolved entry list and evaluates the skill and entry declarations on the resolved draft. The forms-provision route case exercises a later entry. Phase interpolation still uses the CLI workspace directly. The schemas and dispatch readers are unchanged. The invoke contract and input-resolution docs still point to the changed handoff drafting page. Its declared-input rule matches the write path, and F1 accounts for its conflict claim. No AREA or index file changed. `git diff --check origin/main...HEAD` passed. No paid sessions or covered operations ran.

## Test-Change trailers

- `cc26dee2e69804377b7325c5aacef98560f0cb29` — `Test-Change: .claude/hooks/tests/handoff-resolver.test.ts adds the resolver-declared-workspace gate describe block with four cases for brief criteria 1-4; no existing expectation changed.` The path qualifies under the installed `src/test-files.ts` rule. The diff adds the four cases described and changes no existing expectation. The cited brief criteria apply. F1 identifies the missing combined-source case.
- `bb4c753f47019ccb96349ceb1d8b1320ddfdb088` changes the resolver and its doc only. No test-path trailer is required.

## 2026-12-01 — check.repair

Both initial reviews cover `bb4c753f47019ccb96349ceb1d8b1320ddfdb088`. F1 is the only Fix. Slot A's reconciliation note describes a future risk with no current failing caller or test. The kept CLI reproduction still applies to the clean worktree at the reviewed head.

### Handed to A

- **F1** — Restore `WORKSPACE_BINDING_CONFLICT` under brief criterion 4 for a saved Lens draft with `inputs.workspace: seo` retried with `--workspace website` and an overlay containing `workspace: website`. This requires both a resolver change and a red-first regression case that passes both inputs at once and checks that the conflict names both values. T-C4 and T5 cover conflicting sources separately and already pass with the defect. The review probe establishes the regression and is not an unchanged acceptance test for the repair. Evidence: `implementation/check-review-b-workspace-conflict-retry-1796120364941-2791667.log`.

The worktree remains at the reviewed head. The existing criterion runs apply to that head. Run the new regression and the affected planned proofs on the repaired head during `check.fix`.

## 2026-12-01 — check.review after check.fix

- Base: `01b06a57e2e2637d84465fdfa3e1c21bffc66176`.
- Prior reviewed head: `bb4c753f47019ccb96349ceb1d8b1320ddfdb088`.
- Repaired head: `4bb272f802b1af241412fdc155b6c933ce1b1bb0`.
- Verdict: **ready**.

**F1 resolved.** `createDraftHandoff` checks the merged phase and saved inputs against the CLI workspace before the overlay can replace them. The post-resolution check still covers the resulting value, and the workspace assignment still requires an active receiving declaration. The repaired behavior now matches the refusal documented in `.claude/workflow/orchestrator/handoff-drafting.md:59`. No new documented behavior or AREA/index change.

The range-diff showed the two previously reviewed commits unchanged, followed by `58539e0a0c` (F1 reproduction) and `4bb272f802` (agreement guard). `git diff --check` passed. The reproduction commit's `Test-Change:` trailer names `.claude/hooks/tests/handoff-resolver.test.ts`, cites the original CLI evidence in `check-review-b-workspace-conflict-retry-1796120364941-2791667.log`, and accurately records one added case with existing assertions preserved. The product commit touches no test path.

| Evidence | Kept log under `implementation/` |
|---|---|
| F1 reproduction failed before the guard because the retry returned successfully | `check-f1-repro-red-1796120815029-2974716.log` |
| F1 reproduction passed after the guard, requiring the conflict code and both values. Resolver file: 148 passed, 0 failed | `check-fix-resolver-file-1796121048315-3009726.log` |
| Planned C1, C2, C3 and C4 commands passed on the repaired head, with both conflict cases selected by C4 | `check-c1-go-live-schema-1796121071172-3013734.log`, `check-c2-lens-direct-1796121071461-3013821.log`, `check-c3-prep-write-1796121071759-3013907.log`, `check-c4-conflict-1796121072048-3013993.log` |
| Leaf verify recorded green on the repaired head, including typecheck in cheap | `check-setup-1796121077571-3014330.log`, `check-cheap-1796121099730-3014330.log` |

Read back the kept proof logs. No new blocking findings or slot B nits. No paid sessions or covered operations ran.

## 2026-12-01 — check.repair after red merge

- Run: `188588c5-e380-4515-86ff-b9d8ad851ce1`.
- Merge attempt: `4a886f9b-37eb-44e0-9435-69f3d866aea8`.
- Rejected top and current head: `4bb272f802b1af241412fdc155b6c933ce1b1bb0`.
- Patch base from `issues/verify-runs.jsonl`: `01b06a57e2e2637d84465fdfa3e1c21bffc66176`. No `base_verdict` or refusal text was recorded.

**Main-caused failure.** The only red test was `session-ended close refuses when a new file lands under a declared directory mid-window` in `.claude/hooks/tests/stop-excluded-worker.test.ts:739`.

- Land's `bun run framework:verify` exited 1 when the stop CLI returned 0 instead of refusing. The named rerun also exited 1. It refused with `STOP_EXCLUDED_WORKER_UNRESOLVED` because the worker lifecycle ledger was missing, before reaching the expected `STOP_EXCLUDED_STILL_WRITING` check. Both logs were read with `akrogon log`: `implementation/check-verify-1796121722034-3035492.log` and `implementation/check-verify-1796121727636-3035492.log`.
- The isolated command `akrogon run-check --name review-b-land-stop-window -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/stop-excluded-worker.test.ts -t '^session-ended close refuses when a new file lands under a declared directory mid-window$'` reproduced the named rerun's missing-ledger refusal with 1 fail. Receipt: `check review-b-land-stop-window: 1 implementation/check-review-b-land-stop-window-1796121782110-3495510.log`.
- The test seeds its own handoff and worker ledger and invokes `stop-excluded-worker.ts` directly. That CLI checks the ledger at lines 489–493 before starting the stillness check at line 523. The leaf changes only the draft resolver, its tests and its docs. It cannot change those test inputs or the close path. The full-suite symptom is also consistent with a timing race in the test: its writer waits a fixed 400 ms from spawn, while the stillness check starts only after the CLI loads the ledger and checks file holders. The same test title appears as red in earlier merge receipts for other leaves, including `36517ff4-f398-4d0a-9094-d5823410a0e5`.

The isolated failure and causal trace put the red on main, outside the resolver leaf. Stop the leaf at `failed` pending recovery of the main check. The rejected head is unchanged and no repair was handed to slot A.

## 2026-12-01 — check.review after main recovery

- Rejected merge run: `188588c5-e380-4515-86ff-b9d8ad851ce1`.
- Prior reviewed base/head: `01b06a57e2e2637d84465fdfa3e1c21bffc66176` / `4bb272f802b1af241412fdc155b6c933ce1b1bb0`.
- Rebased base/head: `18b8df3f7c49952ba2dadf35af40d4cafb001d47` / `3221bf37affe669b2af758315a76a9d81c9b6dfc`.
- Verdict: **ready**.

The independently computed range-diff marks all four resolver commits equivalent across the rebase (`cc26dee2e6` → `26d0c02940`, `bb4c753f47` → `c88cf1de3b`, `58539e0a0c` → `ae2344faec`, `4bb272f802` → `3221bf37af`). Both test trailers carried forward with their cited sources. The leaf has no new patch, documentation or AREA/index change. F1 remains resolved. `git diff --check origin/main...HEAD` passed and the worktree is clean.

Main commit `18b8df3f7c` repaired the test that blocked the merge. The implementation report preserves the rejected run, both SHAs, the isolated failing command and diagnostic, and the same command and arguments on the new base and head. The named `stop-excluded-worker` test now passes in isolation. Read both logs with `akrogon log`: `implementation/check-review-b-land-stop-window-1796121782110-3495510.log` (1 fail on rejected head) and `implementation/check-fix-stop-window-repro-1796125415102-1210736.log` (1 pass on rebased head).

The resolver file is green at 148 passed and 0 failed on the rebased head (`implementation/check-fix2-resolver-file-1796125433549-1212272.log`). Read back the exact planned criterion runs: `check-c1-go-live-schema-1796125443888-1217359.log`, `check-c2-lens-direct-1796125444240-1217474.log`, `check-c3-prep-write-1796125444575-1217593.log`, and `check-c4-conflict-1796125444927-1217687.log`; all passed. Verified leaf receipt `22573d35-7270-424b-ac52-623c97061bde` records setup and cheap exit 0 on `3221bf37af` with `implementation/check-cheap-1796125475230-1217983.log`. No new findings. No paid sessions or covered operations ran.
