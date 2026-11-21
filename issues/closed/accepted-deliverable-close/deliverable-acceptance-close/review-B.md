# Slot B review

2026-11-20 · check.review · verdict `fix`

Base `3695f13851f835aaa10a2d18cfc95fd98d1cc9b8`  
Reviewed head `262cf59831b27010ada23918d5a38b0438dcd93f`

## Fixes

- **F1 — Approve treats valid promoted files as missing.** A checkpoint phase can declare shared outputs in its handoff and list valid sibling files in the execution log's inventory. I used the existing promotion fixture with `checkpoint: true`, a missing `tokens.yaml`, and a valid inventoried `design-system.md`. The acceptance script recorded the answer for `tokens.yaml`, the printed recheck returned 0 and stored the dispatch as passed, and real promotion moved `design-system.md` into the shared root. Typing `A` then opened a new problem for that healthy file and left the gate `awaiting_user`. `.claude/hooks/userprompt/userprompt-controls.ts:114` reads the local path after `.claude/hooks/infrastructure/shared-promotion.ts:374` moves the tree. This fails criterion 4's first-Approve outcome. The current tests seed a missing file outside a promoted tree or simulate a move of just the failing file, so neither detects a healthy sibling becoming a false failure. Prove both criterion 4 outcomes through the real promotion and Approve paths. D7 explicitly keeps Approve's scan local, so any change to that locked decision belongs to A. Preserve the required fresh acceptance for an existing failing file whose binding changes on promotion, and keep promotion-path remapping out of `residue-triage.ts`. Evidence: `check review-b-checkpoint-promotion: 1`, `implementation/check-review-b-checkpoint-promotion-1795208161505-821488.log`.
- **F2 — The missing-file answer survives when an unreadable regular file appears.** An artifact restored or generated at an already accepted missing path can exist with permissions that prevent the completion user from reading it. Starting with the existing inventory fixture, I accepted missing `tokens.yaml`, created a regular file at that path, and verified that reading it returned `EACCES`. The printed recheck logged its placeholder scan failure, then returned 0, promoted the unreadable file and advanced to `finish`. `.claude/hooks/infrastructure/deliverable-verification.ts:464` produces an acceptable checker finding, and `scannedArtifact` at line 259 swallows the read failure and supplies the same empty artifacts map recorded when the file was absent. This fails criterion 2 and the brief's byte-binding guarantee. An unreadable existing artifact needs to block without inheriting the missing-file answer. For successful reads, derive the hash from the same buffer the placeholder check judged at lines 449–462 so a save between two reads cannot bind a different revision. Evidence: `check review-b-unreadable-artifact: 1`, `implementation/check-review-b-unreadable-artifact-1795208233984-856505.log`.

## Docs

- **N1 — Phase lifecycle summary.** `.claude/docs/phase-lifecycle.md:19` still says progression is blocked if deterministic checks fail. The new acceptance path qualifies that statement. The operator procedure in `.claude/workflow/orchestrator/residue-triage.md:41` gives the correct recheck command. I defer the summary wording because the operative instructions still work. A workflow instruction routing operators away from that close would make it blocking. The hook and workflow area pointers still resolve, and the directory and checkpoint contracts were read. The existing placeholder statement in validation was already at odds with the scanner on the base.

## Verification

- `issues/verify-runs.jsonl` receipt `750cea40-b7c8-425c-b8b9-4361683167fd` records `cheap` exit 0 on the exact reviewed head. Its kept log is `implementation/check-cheap-1795208012914-652379.log`. The kept touched-file run has 90 passes and the adjacent run has 131. The test code and product inputs for those runs match the reviewed head. The leaf diff leaves the runner and its configuration intact. `git diff --check` passed.
- Criteria 1, 2, 5 and 6 have the planned green runs. The reviewed criterion 2 scenarios cover drift with readable bytes, and F2 shows the uncovered scan-error path. Criterion 4's planned run was green for the manually seeded cases, with the real promotion case red in F1. The red-first and deliberate-break logs show five c1/c3/c5 failures, two c4 failures, three TE1 failures and four TE2 failures.
- Criterion 3 correction accepted. The old filter's unchanged-handoff title no longer matches once that case was folded into the criterion 1 test. The placeholder case keeps its filter. The combined filter selects the same two outcomes and the original red log shows both fail before implementation. I ran the corrected command exactly on this head. `check review-b-c3-corrected: 0`, 2 passes, `implementation/check-review-b-c3-corrected-1795208183289-836147.log`.
- The leaf declares no grant and no paid or live action. The review used local, disposable test repositories. The scoped reproofs have completed entries in `issues/timings.jsonl`.

## Test-Change trailers

`ceb5b8445c`

- `Test-Change: .claude/hooks/tests/promotion-recheck.test.ts adds 14 criterion cases plus buildFixture checkpointPromote/finalStep options and an inventoryLog helper; no existing expectation changed`. The cited source is brief criteria 1–3 and 5 and their planned cases. The file adds 12 cases, with the other two in the checkpoint suite. The diff preserves the existing assertions, and the baseline run had 76 passes.
- `Test-Change: .claude/hooks/tests/userprompt-deliverable-gate.test.ts adds 2 criterion cases and threads handoff/handoffPath through seedFailure and its callers; no existing expectation changed`. The cited outcomes are criterion 4 and D7. Existing assertions are intact. The criterion cases have the boundary gap described in F1.
- `Test-Change: .claude/hooks/tests/deliverable-verification.test.ts threads the planned handoff/handoffPath input fields through recordDeliverableOutcome call sites; no existing expectation changed`. D4 supplies the required signature change and the existing assertions are intact.

`5baf3af30f`

- `Test-Change: .claude/hooks/tests/promotion-recheck.test.ts moves the single-acceptance assertion before the printed recheck; real output: residue_acceptances is swept to 0 by deleteBlueprintPhaseRecords on the phase advance`. `implementation/check-c1-proof-1795207807721-465860.log` confirms the close succeeded before the old assertion found zero records. The new assertion plus successful recheck still proves a single answer suffices.
- `Test-Change: .claude/hooks/tests/userprompt-deliverable-gate.test.ts replaces the fabricated seedFailure seed with the real verification outcome so artifacts bind the scanned sha; real output: first Approve printed 'Checkpoint approved' instead of the required refusal`. Confirmed in `implementation/check-c4-proof-1795207851792-517451.log`. Seeding the real scan fixes the initial artifact binding. The test still simulates promotion, as described in F1.

`262cf59831` changes no paths matched by `src/test-files.ts` and has no trailer.

## 2026-11-20 check.repair

**F2 repaired** in `5ee6c681ff` (regression) and `0e799d53dc` (fix). The verifier records artifact inspection errors as unrun checks, which the existing residue acceptance path refuses. The placeholder scan hashes the buffer it inspected. Every producer of an artifact binding now passes actual bytes to `artifactBinding`, and the verifier preserves the scan error instead of returning an empty binding on a read failure.

The new case drives the printed recheck after a regular file with unreadable permissions appears at an accepted missing path. Before the fix the command returned 0 and promoted the file despite `EACCES`. On the repaired head it returns 1 with `VERIFICATION_FAILED`, names the artifact, leaves the phase at `promote`, and creates no shared output.

- `check repair-b-f2-red: 1` — `implementation/check-repair-b-f2-red-1795208386196-938464.log`.
- `check repair-b-f2-fixed: 0` — `implementation/check-repair-b-f2-fixed-1795208509022-990831.log`, same targeted command on `0e799d53dc`.

Replayed the planned proof commands on `0e799d53dc`. Criteria 1–3 and 5–6 passed their planned cases. The seeded checkpoint cases passed, and the real-promotion defect in F1 remains open.

| Check | Exit | Cases passed | Log under `implementation/` |
| --- | --- | --- | --- |
| repair-b-c1 | 0 | 3 | `check-repair-b-c1-1795208510063-991040.log` |
| repair-b-c2 | 0 | 8 | `check-repair-b-c2-1795208512404-991726.log` |
| repair-b-c3 | 0 | 2 | `check-repair-b-c3-1795208513143-992697.log` |
| repair-b-c4 | 0 | 2 | `check-repair-b-c4-1795208513434-993052.log` |
| repair-b-c5 | 0 | 1 | `check-repair-b-c5-1795208514329-993248.log` |
| repair-b-c6 | 0 | 1 | `check-repair-b-c6-1795208514759-993497.log` |
| repair-b-touched | 0 | 91 | `check-repair-b-touched-1795208527735-993706.log` |

## Handed to A

- F1 requires changing D7's locked local-only Approve scan. Preserve criterion 4's first-Approve outcome for a still-missing accepted file and its fresh-answer outcome for the moved failing file. Use the existing `promotion-recheck.test.ts` fixture and real UserPromptSubmit hook to prove both cases: keep a valid sibling in the shared tree and confirm Approve never records it as missing. The initial review's `review-b-checkpoint-promotion` log shows the failure.

## 2026-11-20 check.review after check.fix

Verdict `fix`. Base `5364afd815f16a2c94f88fef754cb02ac8c1af52`; reviewed head `a4e712fa7f2223b23af5f0e3d5e99479741ba1bf`.

`git range-diff 3695f13851..262cf59831 5364afd815..a4e712fa7` matched all three previously reviewed patches. Reviewed the four added repair commits `c82045ee9f`, `b5581029a6`, `aafa489815` and `a4e712fa7f`. Evidence: `check rereview-b-range: 0`, `implementation/check-rereview-b-range-1795208994243-1432119.log`. The repair diff leaves the test runner and its configuration intact. `git diff --check` passed.

### Findings

- **F1 remains open for files named relative to a handoff output directory.** Workers can name outputs in a unit log or inventory relative to `inputs.output_dir` or `inputs.output_path`. The existing `unit log outputs resolve relative to the handoff output_dir` test covers that path contract before promotion. In the real checkpoint fixture with `inputs.output_dir = LOCAL_ROOT`, a missing `tokens.yaml` and a clean `valid.md` listed by filename in the execution log, I accepted only `tokens.yaml` and ran the printed recheck. It passed, promoted `valid.md` and armed the gate. Approve then created a new missing-file problem for `valid.md` and left the gate awaiting approval. The same scenario with a repo-relative inventory entry cleared the gate on the first Approve. Both `.claude/hooks/infrastructure/deliverable-verification.ts:254` (existence) and line 430 (placeholder scan) remap the bare entry before appending the local output directory, so the joined path misses the shared-root remap. Resolve both scans through the same promotion-aware candidate walk, remapping the complete output-directory candidate. Prove the first-Approve and moved-failing-file outcomes with that relative path form. This is the original F1 criterion 4 failure on another supported path form. Evidence: `check rereview-b-f1-output-root: 1`, `implementation/check-rereview-b-f1-output-root-1795209043882-1499189.log`.
- **F2 confirmed repaired after rebase.** The unreadable-file test still blocks the printed recheck with `VERIFICATION_FAILED`. Evidence: `check rereview-b-f2: 0`, `implementation/check-rereview-b-f2-1795209060367-1513963.log`.

### Verification

- A's F1 red log (`check-f1-repro-red-1795208723670-1088823.log`) records the false refusal on a healthy file named by its repo-relative path. The same test passed on the final head (`check-f1-repro-fixed-1795208748041-1116108.log`) and verifies one fresh answer clears the moved failing file. The two planned checkpoint tests also passed on recheck (`check rereview-b-checkpoint: 0`, `implementation/check-rereview-b-checkpoint-1795209060130-1513962.log`). These green cases and the real output-directory failure above account for the partial F1 repair.
- Post-repair logs on the handed-off head show 92/92 touched tests and 63/63 adjacent tests. Configured `cheap` was inconsistent on the same head: receipt `2ae13a92-783b-47c1-9839-032dbcd7bf7d` ended 137 with SIGKILL in `test:satellite-fixture-network` (`check-cheap-1795208877343-1165794.log`), then receipt `3e1d9981-58f7-434e-ba6f-850de5838b97` ended 0 (`check-cheap-1795208953221-1306571.log`). Both logs read back. The F1 reproduction is independent of that check.
- D7's revised promotion probe is consistent with the design's requirement to keep the remap out of `residue-triage.ts`. The checkpoint operator procedure still describes the right contract. No documented behavior changed in the repair diff. All additional runs were local, with completed check entries and no covered launch.

### Repair Test-Change trailers

- `c82045ee9f`: `Test-Change: .claude/hooks/tests/promotion-recheck.test.ts F2 and brief criterion 2: a regular artifact created at an accepted missing path with unreadable permissions must block the printed recheck.` F2's kept red and green runs establish the source and fix. Existing cases are intact.
- `aafa489815`: `Test-Change: .claude/hooks/tests/promotion-recheck.test.ts adds the checkpoint Approve reproduction case plus a runPrompt helper driving the real userprompt-controls hook in the fixture repo; no existing expectation changed`. The new case comes from F1 and criterion 4, with real promotion and Approve. Existing cases are intact. The narrower path form it uses leaves the open F1 case above.
- `b5581029a6` and `a4e712fa7f` change no test-file-matched paths.

## 2026-11-20 check.repair, round 2

**F1 repaired** in `6bce97fba2` (regression) and `a240d19571` (fix), starting at `a4e712fa7f`. The earlier fix supplied promotion roots, but its test used paths already rooted at the repository. The existence check and placeholder scan both remapped the bare filename before resolving it under the handoff output directory. I searched for callers of `remappedObligationPath`, `obligationCandidates`, and `obligationSatisfied`. Both output-directory joins were in the verifier. The existence check, failure binding lookup, and placeholder scan now share `obligationCandidates`, which remaps each complete path, including framework paths beginning with `/.spec/`. The other callers check complete paths directly, with the shared-promotion replay calling the same existence helper.

The regression exercises both criterion 4 outcomes through the acceptance script, printed recheck, real promotion, and Approve. A bare inventory filename resolved through `inputs.output_dir` points to a healthy promoted file, and the first Approve clears the gate using the original missing-file acceptance. A leading-slash `inputs.output_path` with a failing draft re-binds that draft to its shared path, and one fresh acceptance for the draft clears the gate.

- `check repair-b-f1-relative-red: 1` — `implementation/check-repair-b-f1-relative-red-1795209216554-1586130.log`. Both cases failed when Approve named the healthy `valid.md`.
- `check repair-b-r2-f1: 0` — `implementation/check-repair-b-r2-f1-1795209273155-1603028.log`. Both cases passed on committed head `a240d19571` with the same test command.

Reran the planned proofs on `a240d19571`, including the existing real-promotion test and both earlier checkpoint cases. Criterion 2 still covers F2.

| Check | Cases passed | Log under `implementation/` |
| --- | --- | --- |
| repair-b-r2-c1 | 3 | `check-repair-b-r2-c1-1795209274239-1603471.log` |
| repair-b-r2-c2 | 8 | `check-repair-b-r2-c2-1795209276762-1603910.log` |
| repair-b-r2-c3 | 2 | `check-repair-b-r2-c3-1795209277554-1604808.log` |
| repair-b-r2-c4 | 2 | `check-repair-b-r2-c4-1795209277887-1605108.log` |
| repair-b-r2-c4-promotion | 3 | `check-repair-b-r2-c4-promotion-1795209279308-1605240.log` |
| repair-b-r2-c5 | 1 | `check-repair-b-r2-c5-1795209279780-1605801.log` |
| repair-b-r2-c6 | 1 | `check-repair-b-r2-c6-1795209280280-1606009.log` |
| repair-b-r2-touched | 94 | `check-repair-b-r2-touched-1795209294885-1606205.log` |

Configured verification passed on exact head `a240d19571c8c01130415f3cc569cafb732ea94a`. Receipt `3d52ffdb-8b4c-4a8a-b8a5-b61fd7cac432` records `cheap` exit 0 in `implementation/check-cheap-1795209330121-1613534.log`. The worktree is clean and `git diff --check` passed.
