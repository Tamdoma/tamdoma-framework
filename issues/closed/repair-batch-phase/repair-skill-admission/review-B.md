# Review B: repair-skill-admission

Date: 2026-10-21. Phase: check.review. Verdict: **fix**.

Base: `f963877cc5f7822da2b1eee8372788fafb7a30b2`.
Reviewed head: `24fddfa1bf1f29a1a5e96f1ad6a9eccc7d67d661`.
The report names `15d364dd4bb4af36b688fcc2e04c4e89d7da025f`; the later commit changes only commit metadata, with the same tree. Worktree was clean. No peer review was read. No positions-B.md or rebuttal-B.md exists.

## Fixes

### F1: Planned combined hooks proof is red and its runner correction is not recorded

Source: the exact nine-file command under plan.md “Verification at implementation end”, run on the reviewed head. It returns 563 pass / 31 fail, including the new lowercase repairs_with case and both new repair route-binding cases. The files change process-wide workspace/spec-root state, so their combined non-isolated execution does not provide valid proof. The report records filtered runs instead of this planned run and does not record a proof-command correction.

The same nine files with `--isolate` return 594 pass / 0 fail, matching the runner semantics documented in `.claude/hooks/AREA.md` for hooks:selftest. This is evidence for correcting the proof command, not a silent replacement of the planned command. No product failure is established by these shared-process failures.

Consequence today: the planned final proof fails, and the report's “all nine done-criteria verified” statement omits that failed command. Gap: the check-issue requirement to run planned proof commands, and the plan.synthesis equivalence guard for corrections.

Required repair: A records old and corrected commands, reason, same cases/count, and deliberate-break evidence under the proof-command correction rule. Preserve the complete nine-file scope. This is a proof-command correction handed to A, not a request for new runner machinery.

Evidence:
- `check review-b-planned-hooks: 1 implementation/check-review-b-planned-hooks-1792575905648-3970523.log`
- `check review-b-isolated-hooks: 0 implementation/check-review-b-isolated-hooks-1792575928987-3974334.log`

Both logs were read with `akrogon log`. The isolated run is a diagnostic comparison, not an accepted replacement receipt.

### F2: Criterion 8 has no checkpoint repair-completion proof

Source: the planned `site-client-review` completion scenario, explicitly named in brief criterion 8. The only added completion test, `.claude/hooks/tests/posttool-progression.test.ts:303`, constructs a non-checkpoint phase and asserts only current_phase_index and step_commits. The existing checkpoint test exercises the phase's own skill, while the checkpoint integration tests in repair-skill-admission.test.ts exercise PreToolUse admission, not completion.

Consequence today: the suite does not catch a repair completion arming/replacing checkpoint_gate or modifying the saved snapshot. This distinction matters because posttool-core.ts handles checkpoint phases before its repairs_with return. The non-checkpoint repair test would still pass if repair attribution reached the repairs_with return, while a checkpoint repair would take the earlier checkpoint mutation branch.

Required repair: add the planned checkpoint+repairs_with completion case using the existing processProgression harness. Assert state bytes/snapshot and checkpoint state remain unchanged, plus no cohort/step-commit side effects. Retain the non-checkpoint case and strengthen its unchanged-state assertions where needed. This blocks on the explicitly named criterion 8 outcome, not on an invented production scenario. Existing machinery is sufficient; this is a missing case for A.

### F3: Criterion 7 subroutine route ownership has no repair lookup test

Source: the planned repair dispatch into a routed gate, explicitly named in brief criterion 7. `.claude/hooks/tests/handoff-route.test.ts` is unchanged. The report's C7 run with `-t "route"` executes only the old unresolvable-carrier and explicit-override tests. Neither resolves a repairs_with gate and observes the repair worker's subroutine entries. The new gate-route-binding tests cover completion dispatch-route resolution through skill-completion.ts, a different consumer. The phase-actor unit test checks the helper, not subroutine-registry.ts wiring.

Consequence today: reverting the changed route expression in subroutine-registry.ts:163 to `routeOverride ?? phase?.route ?? null` can leak the gate's route to repair subroutine lookup without these criterion tests catching that wiring defect. This leaves the subroutine-entry half of criterion 7 unproven.

Required repair: add the planned resolved repair-carrier test through resolveHandoffRouteEntries with a gate route, asserting `{route: null, entries: []}` for the repair skill, the phase route for the own skill, and explicit repair-route override behavior. Ensure the case proves the carrier actually resolves, rather than passing via an unresolved phase. Existing handoff-route fixtures/harness can run this case; hand it to A.

## Verification and scope

Read brief.md, design.md, plan.md, implementation/report.md, the skill and ponytail reference, all changed production paths and tests, and the affected workflow documentation. `.claude/workflow/orchestrator/parallel.md` Repair Lane and satellite-network-v2.md Dispatch/Close Branches already describe this behavior. No documented behavior needs changing. No AREA.md changed. No lesson was removed.

The predicate is used at all planned named-phase admission sites. Skill-only inference and posttool attribution remain primary-only. Phase route ownership is separated in all planned readers. The report's C1 and C6 logs demonstrate real batch-lane output reaching the spawned hook. The existing cheap verification log is green; it does not run the criterion hooks tests. No configured checks or runner configuration were skipped, filtered or disabled in the diff. Filtered criterion commands and the missing combined proof are assessed in F1-F3.

Additional kept evidence, read back with akrogon log:
- `check review-b-inspect: 0 implementation/check-review-b-inspect-1792575871915-3967273.log` — tree, commits and production diff.
- `check review-b-tests-diff: 0 implementation/check-review-b-tests-diff-1792575887325-3969079.log` — test diff.
- `check review-b-setup: 0 implementation/check-review-b-setup-1792575894133-3969923.log` — locked configured setup before dependency-using review proof.
- `check review-b-typecheck: 0 implementation/check-review-b-typecheck-1792575954754-3976400.log` — hooks typecheck.
- Implementation criterion logs C1-C9 and `check-cheap-1792575782295-3875804.log` were read through akrogon log. C9's filtered command omits the non-empty-envelope case, but the complete isolated suite runs it, so that omission adds no separate Fix.

No live/paid actions or grants were needed. No code was changed or committed. No Nits or operator actions.

## Test-Change trailers

Checked against `/home/ivan/Work/infra/akrogon/src/test-files.ts` and the actual diff:

| Commit | Trailer path | Judgment |
|---|---|---|
| 15d364dd4 | .claude/hooks/tests/repair-skill-admission.test.ts | New C1/C2/C6 cases; no old assertion changed. |
| 15d364dd4 | .claude/hooks/tests/analytics-config-contracts.test.ts | Six fixture call changes preserve expectations, using the existing explicit-route parameter instead of an incomplete ParsedPhase. Source is the changed typed route ownership contract. |
| 15d364dd4 | .claude/hooks/tests/gate-route-binding.test.ts | Added C7 cases and generalized fixture helpers; old expectations retained. |
| 15d364dd4 | .claude/hooks/tests/handoff-resolver.test.ts | Added C5 cases; old expectations retained. |
| 15d364dd4 | .claude/hooks/tests/phase-actor.test.ts | Added helper/normalization cases; old expectations retained. |
| 15d364dd4 | .claude/hooks/tests/posttool-progression.test.ts | Added repair completion case; criterion gap is F2. |
| 15d364dd4 | .claude/hooks/tests/validate-handoff-schema.test.ts | Added admission/refusal cases; old expectations retained. |
| 15d364dd4 | .claude/hooks/tests/validate-phase-sequence.test.ts | Added named-phase and skill-only cases; old expectations retained. |
| 24fddfa1b | .claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts | Extra trailer, not a test path under the rule; no tree change in this commit. |
| 24fddfa1b | .claude/hooks/posttool/skill-completion.ts | Extra trailer, not a test path under the rule; no tree change in this commit. |

Verdict: **fix**. Request check.repair. The proof correction and missing cases fall within the skill's exceptions handed to A after repair triage.


## 2026-10-21 check.repair

Reviewed both initial reviews for head `24fddfa1bf1f29a1a5e96f1ad6a9eccc7d67d661`. A recorded ready with no Fixes. B's F1-F3 remain open. The worktree is clean and HEAD is unchanged, so prior evidence is retained. No product defect requiring a B-owned implementation repair was identified. No changes, repair commits, live proofs, or operator actions were needed. Checks were not repeated because no proof input changed and this pass routes all outstanding work to A rather than merge.

Evidence: `check repair-b-triage: 0 implementation/check-repair-b-triage-1792576056196-3981288.log`, read back through `akrogon log`, confirms unchanged HEAD and clean worktree.

### Handed to A

- **F1** — Proof-command correction exception: record the nine-file command's change to the configured isolated runner, old/new commands, reason, identical test/case scope and deliberate-break evidence in implementation/report.md under plan.synthesis's equivalence guard. Existing Bun runner is available.
- **F2** — Criterion 8 lacks a case the existing processProgression harness can run: complete a checkpoint+repairs_with phase as its repair worker (site-client-review/dev-assemble-batch), proving phase bytes/snapshot and checkpoint state remain unchanged, with no cohort/step-commit side effects. Strengthen the existing non-checkpoint case's unchanged-state assertions as described in the finding.
- **F3** — Criterion 7 lacks a case the existing handoff-route harness can run: resolve an admitted repair carrier at a routed gate, assert no inherited route/subroutine entries, retain own-skill route behavior, and prove an explicit repair route wins. Confirm phase resolution so an unresolved carrier cannot make the no-route assertion pass accidentally.

Disposition: request `check.fix` for A. No Fix was repaired in this pass; all three meet explicit check.repair handoff exceptions. No machinery or external dependency is missing.

## 2026-10-21 check.review after check.fix

Verdict: **ready**. Reviewed base `325740ab81b4b150b48b8646b0aae844050a400f`, head `455af5b513ac78fc24faaf27efb6dcd011ffcfc5`. Worktree clean. Re-read the brief, design, plan, implementation report, skill and ponytail reference. No debate artifacts exist (`debate: no`).

Computed `git range-diff f963877cc5f7822da2b1eee8372788fafb7a30b2..24fddfa1bf1f29a1a5e96f1ad6a9eccc7d67d661 325740ab8..455af5b51`. Both earlier commits compare equal. Repair consists only of `9fd3b25f4` and `455af5b51`, adding tests in handoff-route.test.ts and posttool-progression.test.ts. No upstream commit was reviewed as repair.

### Earlier findings

- **F1 resolved.** The report records old/new nine-file commands, shared-process failure reason, configured isolated runner semantics, unchanged case scope and deliberate-break evidence. Both deliberate breaks run all 599 cases: route leakage produces 598 pass / 1 fail in the new subroutine lookup case; widening posttool attribution produces 598 pass / 1 fail in the new checkpoint completion case. The restored committed head runs 599 pass / 0 fail. This meets plan.synthesis's equivalence guard. The five added cases explain the increase from the earlier 594-case isolated run. Omitting the timings-output flag preserves test scope and avoids rewriting a tracked artifact.
- **F2 resolved.** The new checkpoint+repairs_with completion uses the site-client-review skill pair and the existing processProgression harness. It asserts saved state bytes, phase index, checkpoint_gate, cohort_tracker and step commits remain unchanged. The existing non-checkpoint repair case gains equivalent state assertions. The deliberate attribution break activates the checkpoint and fails this case, proving it reaches the relevant branch.
- **F3 resolved.** The new route cases prove the repair carrier resolves the named gate, the repair worker inherits no route or entries, the primary skill retains its route and entries, and an explicit repair route wins. Fixture skill manifests, the bound temporary repository root and registry invalidation prevent the prior unresolved-carrier false pass. Restoring the old phase-route expression fails the repair-worker assertion with received route `writing`.

### Verification

Read the saved proof logs through `akrogon log`:

- `check fix-f1-break-route-leak: 1 implementation/check-fix-f1-break-route-leak-1792576537277-4142636.log` — deliberate break, 598 pass / 1 fail.
- `check fix-f1-break-posttool-match: 1 implementation/check-fix-f1-break-posttool-match-1792576546418-4149174.log` — deliberate break, 598 pass / 1 fail.
- `check fix-nine-file-isolated: 0 implementation/check-fix-nine-file-isolated-1792576568652-4159340.log` — restored committed head, all 599 cases across the same nine files pass, including both repaired criterion scenarios.
- `check cheap: 0 implementation/check-cheap-1792576599273-4161407.log` — configured check from successful `akrogon verify` on the repaired head.
- `check recheck-b-repair-diff: 0 implementation/check-recheck-b-repair-diff-1792576686250-4175033.log` — independent range-diff, full repair diff, runner configuration and live Repair Lane documentation.
- `check recheck-b-fixture-context: 0 implementation/check-recheck-b-fixture-context-1792576704519-4175572.log` — fixture setup, cleanup and clean worktree.
- `check recheck-b-proof-summary: 0 implementation/check-recheck-b-proof-summary-1792576714602-4175871.log` — checkpoint deliberate-break excerpt and current phase/head history.

The initial context inspection returned exit 1 because it attempted to read absent optional debate files. This was a read-only inspection command, not a configured check or proof failure; status confirms debate is disabled. Its kept log is `implementation/check-review-b-context-1792576676943-4174713.log`.

Current proof ran after the latest fixture and test edits. No configured check, planned case or runner configuration was skipped or disabled. Production code is unchanged in repair, so the earlier hooks typecheck evidence remains applicable. No rerun was needed because current proof is complete and no additional concern remains. No documented behavior changed in repair; the live Repair Lane documentation remains accurate. No AREA.md or lesson changed. No new Fixes, Nits, operator actions, live operations or grants.

### Test-Change trailers after refresh

The earlier trailer judgments above apply to rebased commits `a36529e05` and `e39f71d04`, whose range-diff entries are equal. The two added trailers match the path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`:

| Commit | Trailer path | Judgment |
|---|---|---|
| 9fd3b25f4 | .claude/hooks/tests/handoff-route.test.ts | Brief criterion 7 and F3 justify the four new cases and fixture manifests. Existing expectations remain. |
| 455af5b51 | .claude/hooks/tests/posttool-progression.test.ts | Brief criterion 8 and F2 justify the checkpoint case and stronger unchanged-state assertions. No existing expectation was replaced or removed. |

Request `merge` with verdict `ready`.

## 2026-10-21 merge attempt 237cad9f-7740-4fef-84ad-e9c069352654

Applied rebase target: `92aeae9ca4ff684864cd01930c39648f5f33b6e3`. Prior reviewed head: `455af5b513ac78fc24faaf27efb6dcd011ffcfc5`. Tested top: `38d00fdb821e40f729ed80d3bca7f95a2c085cee`. Clean worktree. Independent range-diff shows all four leaf commits equal after rebase. No fetch, rebase, code edit or commit was performed by B.

The command's merge verification run `8658e879-1a6e-4f0e-8322-9f367c9e1c11` ran `bun run framework:verify` and exited 1. Read `implementation/check-verify-1792576964350-4177130.log` through `akrogon log`. Failing unit: `test:audit-design-impeccable`, case `runParity is importable, injects one browser, and never launches its own`, at variant-parity-shared-browser.test.ts:59. Expected subprocess status 0, received status 11 with empty stderr. Its CHILD maps a nonzero runParity result to 11. The runner logged the real case and completed (7 pass / 1 fail in that unit).

Judgment: no plausible cause in this leaf's diff. The leaf changes phase admission and route ownership; the failed case invokes the parity module directly with a supplied browser over the plain-css fixture, without phase/handoff dispatch. The failed test, parity module, browser library, fixtures, package.json and lockfile are unchanged by the leaf. No mechanical repair is justified. Started the required unchanged-head rerun: `akrogon verify --attempt 237cad9f-7740-4fef-84ad-e9c069352654`, run `cf18d154-b4dc-4bd7-a80c-966a593821cb`.

Inspection evidence, read through `akrogon log`: `check merge-b-inspect: 0 implementation/check-merge-b-inspect-1792576986928-157504.log`; `check merge-b-red-receipt: 0 implementation/check-merge-b-red-receipt-1792576992731-157847.log`; `check merge-b-causal-review: 0 implementation/check-merge-b-causal-review-1792577013202-158694.log` (unchanged relevant paths, real test input and range-diff).

Unchanged-head rerun `cf18d154-b4dc-4bd7-a80c-966a593821cb` passed: `verify verify: 0 implementation/check-verify-1792577208734-158600.log`; `verify merge 38d00fdb821e40f729ed80d3bca7f95a2c085cee: green`. Read the log with `akrogon log`, including the formerly failing runParity case passing. Disposition: **inconsistent**, comparing the original red `implementation/check-verify-1792576964350-4177130.log` with this green log on the same head. No known-red comparison or code repair is needed. No advisory failures. Completion owner is issue `repair-batch-phase`, whose ISSUE.md lists only this leaf; its brief has been read.
