# Slot B review

Date: 2026-11-11. Phase: check.review. Verdict: **fix**.

Base: `d41fd0ce3f062f52158fe65d0539473eee82e8c5`.
Reviewed head: `568b25117c99f6495500d6e9a0c103fe0d71cc53`.

Reviewed the brief, design, plan, implementation report, all four changed files, recorder launch callers, fixture README and reference-index pointers. Initial review was independent. No peer review read, code edited or commit created.

## Fixes

### F1 — Create preflight spends the counter before launching any sessions

Location: `.claude/workflow/scripts/record-fixture-weave.ts:457` and `:866`; `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts:517–550`.

Brief criterion 3 explicitly requires the run needing one session beyond its limit to launch exactly the allowed number, including when the excess session is a create batch. The implementation instead calls `guardBatch` for every create job before calling `runBatchChunk`. With two create jobs and `--max-sessions 1`, the second guard throws while no create job has launched. `launched` is a reservation counter in this path, despite being used as the invocation's launch count.

The leaf's own deliberate-break scenario demonstrates this outcome. Its create test emits two handoffs, invokes the real recorder with limit 1, and asserts events equal `['verify']`, meaning zero session launches. It also makes the first batch invocation throw `UNEXPECTED_PAID_LAUNCH`, so it cannot accept the one permitted launch required by the criterion. The current test passes while the promised outcome fails. This blocks on the explicit done-criterion, independent of whether a handcrafted fixture establishes a separate realistic source. In ordinary use, a comma-separated selection producing more create handoffs than the configured limit reaches the same preflight loop.

Evidence: `check review-b-create-count: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/weave-recorder-session-limit/implementation/check-review-b-create-count-1794403254797-1814338.log`, read back with `akrogon log`. The passing case asserts the zero-launch trace above. `runBatchChunk` in `run-satellite-live-replay.ts:662–710` performs the actual launches only after the recorder's complete guard loop has returned.

Required outcome: enforce the invocation limit at each actual create launch, retain the existing ceilings and cleanup behavior, and prove exactly one allowed create launch occurs before refusing the second. Correct the create test expectation and update its proof. The plan's D2/D7 and criterion-3 observation currently prescribe zero launches and therefore also need reconciliation with the locked brief. This finding includes a test-expectation correction, which check.repair hands to A under the skill's repair split.

## Verification evidence

The planned commands were executed with the named test selections. Read the following kept logs with `akrogon log`:

| Evidence | Kept result under `implementation/` | Result |
| --- | --- | --- |
| E1 | `check-recorder-usage-guards-1794402998994-1430936.log` | 13 pass, criteria 1 and old-grant refusal |
| E2 | `check-recorder-green-1794403006107-1441490.log` | Known-good recording passes, new grant and capture limit accepted |
| E3 | `check-recorder-limit-trips-1794403017959-1457834.log` | 3 pass, but create expectation contradicts criterion 3 as F1 explains |
| E4 | `check-recorder-ceilings-1794403024202-1480815.log` | Batch ceiling and judgment ceiling pass |
| E5 | `check-recorder-full-files-1794403107487-1563395.log` | 28 pass, 0 fail, includes final committed test cases |
| E6 | `check-plan-typecheck-1794403113167-1611527.log` | Typecheck exits 0 |
| E7 | `check-cheap-1794403175554-1678716.log` | Configured cheap check exits 0, head identified in its baseline output |

Read the deliberate-break logs for batch-side counting, judgment counting, batch ceiling and judgment ceiling. They fail when their respective guard is removed or widened. Those runs establish that the guard checks bite, but do not establish criterion 3's required create launch count. The earlier `plan-red-create-violation` log fails from mocked `runBun` returning empty phase output and is not valid guard evidence; the plan records the subsequent corrected run separately.

No test or runner configuration is skipped, disabled or filtered beyond the plan's named narrow proofs. The whole-file run follows the test commit and covers all final cases. No later test/helper changes appear in the reviewed diff. The report's claim that every narrow proof ran on the committed final head is chronologically inaccurate: the final product commit follows those runs. The later whole-file run and unchanged product implementation provide the substantive proof, subject to F1. No proof-command correction was claimed.

B ran only the targeted create test for the specific F1 concern. Its command first ran the configured setup under the install lock, then `bun test --isolate ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts -t 'session limit trips on a create batch'`, inside `akrogon run-check --name review-b-create-count`. No full check set or paid/live operation was launched by B.

## Documentation and scope

The fixture README describes the changed recorder behavior, names the required limit and renewed 2026-11-11 literal, and retains the renewal requirement for another paid run. Its affected reference-index pointer exists. No AREA.md is changed. Existing recordings, shared replay implementation and fixture data are unchanged. The session guards for repair and judgment are immediately before their respective launch calls. Usage parsing runs before scratch creation. Failure still reaches the existing scratch/trust cleanup before fixture write-back.

## Test-Change trailers

The path rule in akrogon's `src/test-files.ts` matches both test files and the README under a `test/` path. All three have trailers in the final trailer block:

1. T1, commit `ccdd4ed50a5180617d577e7b4d156f0637977423`: `Test-Change: .claude/hooks/tests/fixture-weave-recorder.test.ts gains --max-sessions usage rows, an old-literal refusal row, and the batch-pool-ceiling case; usage loop pins RECORDER_TEST_FAILURE=session so an unguarded arg cannot reach a real launch`
2. T2, same commit: `Test-Change: .claude/hooks/tests/fixture-weave-recorder-repair.test.ts passes --max-sessions on every recorder spawn, asserts capture_command on the green recording, and gains three session-limit trip cases plus the copy-judgment-ceiling case`
3. T3, commit `568b25117c99f6495500d6e9a0c103fe0d71cc53`: `Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/README.md command inventory and recorded-inputs prose updated to the required --max-sessions argument and the 2026-11-11 grant literal; source: brief criterion 4, no expectations change`

T1/T2 map to brief criteria 1–5 and its changed required CLI. Existing success/failure outcomes remain, with the metadata existence assertion strengthened to a read plus assertions. T3 cites criterion 4 directly. T2's new create case is rejected under F1 because its expected outcome contradicts criterion 3.

## Launch and log audit

`grants[]` and `env_names` are empty. B performed zero covered launches. The 19 pre-review `check-*.log` files match completed check-start/check-end records for this slug in `issues/timings.jsonl`; B's targeted run adds the twentieth completed pair, run `64e565de-6243-436a-ba79-edeb46209540`. There is no abandoned capture requiring recovery among those runs.

The plan/report disclose one unplanned real `claude` process during earlier debugging, killed before a captured Skill dispatch, with no grant. They supply no session ID or cost, so those remain unknown and their assertion that nothing was consumed is not independently established. This is excluded from the free proof evidence and from any claim by B that the entire earlier pass launched no real process. B did not repeat it.

## Nits and operator actions

None. F1 requires repair before merge.

## 2026-11-11 check.repair

Read both initial reviews against unchanged head `568b25117c99f6495500d6e9a0c103fe0d71cc53`, plus the brief, design, plan, implementation report and check-issue references. A reports ready with no Fixes. B's F1 is the only blocking finding and remains open.

No code or test changes, commits, proof reruns or covered launches were made in this pass. Existing proof inputs are unchanged. There are no operator actions or other Fixes for B to repair. F1 is a proven product/expectation defect using existing test machinery, not missing proof machinery.

### Handed to A

- F1 — Correct the create test's zero-launch expectation and the recorder's create launch counting to satisfy brief criterion 3, then record fail-before/pass-after evidence using the existing recorder test and run-check tooling. Exception: check-issue assigns any correction of a test expectation to A. Reconcile the plan's D2/D7 and criterion-3 observation with the brief without weakening its required outcome.

Requested destination: `check.fix`, slot A.

## 2026-11-11 re-check after check.fix round 1

Verdict: **ready**. F1 is resolved. No new Fixes, held Nits or operator actions.

Prior reviewed base/head: `d41fd0ce3f062f52158fe65d0539473eee82e8c5` / `568b25117c99f6495500d6e9a0c103fe0d71cc53`. Refreshed base: `ffa7d3117b17b3c6384ed9091a095fc77e7688d3`. Reported handed-off head: `c3035cc55476da464934927603231d0ac8b1f25f`. Current reviewed head: `fea38c0ca3cd55c895136aea5d8e11f78eb0dd2a`.

### Scope and range comparison

B independently computed both the report's recorded range comparison and its extension to current HEAD through run-check, then read both logs back with `akrogon log`:

- E8: `check review-b-recorded-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/weave-recorder-session-limit/implementation/check-review-b-recorded-range-1794403809987-2626605.log` compares the prior base/head to the refreshed base/reported head.
- E9: `check review-b-repair-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/weave-recorder-session-limit/implementation/check-review-b-repair-range-1794403764757-2574379.log` extends the new range to current HEAD.

The original test/product commits map unchanged to `589deedc79` / `45439565cd`. The repair adds `3e942daee7` (test correction), `c3035cc554` (product fix), and `fea38c0ca3` (empty citation commit). Reviewed those additions only. No changed original patch or conflict resolution requires further review. `git diff c3035cc554 HEAD` is empty, so the final citation commit changes no proof input.

### F1 resolution and proof

The create preflight loop is gone. `batchSeams(budget).launch` calls `guardBatch` immediately before the existing session launcher, sharing the same invocation budget with repair and judgment. Tracing the real `runBatchChunk` confirms it invokes that seam per job, stops launching after a thrown guard, releases the lease, waits for already-started sessions and propagates the failure to recorder cleanup. The shared replay implementation is unchanged. Judgment's invocation guard now sits immediately before its launch. Neither ceiling is widened.

The corrected create case drives the recorder's launch seam, stubs the external session launcher and expects `['verify','batch']` with limit 1 and two jobs. Its over-limit refusal, scratch absence and unchanged fixture assertions remain. Repair/judgment cases now count their create launch through the same seam. The batch-ceiling case observes 22 launches before refusing session 23.

Read back the following repair logs with `akrogon log`:

| Evidence | Kept log under `implementation/` | Observation |
| --- | --- | --- |
| E10 | `check-checkfix-red-create-1794403642448-2419961.log` | Before fix, corrected create test fails because the expected single batch event is absent |
| E11 | `check-checkfix-red-ceiling2-1794403655222-2435485.log` | Before fix, expected 22 launches are absent |
| E12 | `check-checkfix-green-trips-1794403669270-2445970.log` | All three session-kind trip cases pass after fix |
| E13 | `check-checkfix-green-ceilings-1794403674919-2454767.log` | Both existing ceilings pass after fix |
| E14 | `check-checkfix-full-files-1794403703665-2466370.log` | Final test files: 28 pass, 0 fail, including usage, known-good recording, all trip kinds and both ceilings |
| E15 | `check-checkfix-typecheck-1794403707079-2501105.log` | Typecheck exits 0 |
| E16 | `check-cheap-1794403730284-2510495.log` | Configured cheap check exits 0, also confirmed in timings |

The final whole-file proof follows the corrected test cases and product repair. Its inputs are unchanged at current HEAD. The narrow trip/ceiling selections retain the planned cases, and the full-file run covers the planned usage and known-good cases on the repaired implementation. No configured runner or test is skipped or disabled. Plan implementation notes explicitly supersede the old zero-launch observation without weakening criterion 3. This is a product and expectation repair, not a proof-command replacement.

### Repair trailers, documentation and launch audit

- T4, `3e942daee7`: `Test-Change: .claude/hooks/tests/fixture-weave-recorder.test.ts runBatchChunk mock drives seams.launch, session-trace mock stubs launchSkillSessionAsync counting 'batch' events, ceiling case asserts 22 launches; source: brief criterion 3 via review-B F1`
- T5, same commit: `Test-Change: .claude/hooks/tests/fixture-weave-recorder-repair.test.ts three trip cases and the judgment-ceiling case drive seams.launch with a launchSkillSessionAsync stub, create case expects exactly one launch; source: brief criterion 3 via review-B F1`
- T6, `fea38c0ca3`: `Test-Change: .claude/workflow/scripts/record-fixture-weave.ts guards moved into the seams.launch wrapper so sessions are counted at the launch point; source: review-B F1 under brief criterion 3, fix commit c3035cc554`

T4/T5 cite the locked outcome that the old expectation contradicted and are accepted. T6 is an additional citation for the product repair, with no file changes. No other existing test expectation is weakened.

Reopened the fixture README describing the recorder. No additional documented behavior changes beyond the promised limit enforcement. No AREA.md or documentation file is in the repair diff, and no shared replay code or fixture recording changes.

All 31 `check-*.log` files now match completed check records for this leaf in `issues/timings.jsonl`, with no unmatched starts or logs. The repair's red checks are deliberate fail-before proofs, followed by green proofs. B ran only two read-only range comparisons during this re-check, with zero paid/live launches. The prior disclosed debugging launch remains outside the accepted free proof evidence. No reusable Nit is held and no lesson write is required.
