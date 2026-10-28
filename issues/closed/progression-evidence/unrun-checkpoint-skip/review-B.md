# Review B: unrun-checkpoint-skip

Date: 2026-10-27. Slot B, initial check.review, reviewed independently.

Base: `8d960a4616dfd261e9e10b00b35160f2b9133134`
Reviewed head: `1d905dbc19603dba8eeb018560e083dab18396ff`
Verdict: **fix**.

## Fixes

**F1 — Criterion 3's planned proof command selects no tests.** Source: executing the criterion-3 command in `plan.md` against the committed `.claude/hooks/tests/checkpoint-skip.test.ts`. Its `-t 'no gate'` filter does not match `APPROVE with no live gate advances nothing and arms nothing`. The command exits 1 with `regex "no gate" matched 0 tests`, so the planned proof cannot verify the required no-gate approval result. This hits the check-issue requirement to run the planned proof commands and the plan.synthesis proof-command correction rule.

The implementation's full-file run did execute this case successfully, and B independently confirmed `-t 'no live gate'` executes it and passes. This is a proof-command defect, not a demonstrated product defect. A must correct the planned C3 command and record the old command, replacement, reason, same-case coverage and deliberate-break evidence under the proof-command equivalence guard in `implementation/report.md`. No expectation change or new test is needed. This correction belongs to A under check.repair's proof-command exception.

Evidence, read back with `akrogon log`:

```text
check B planned C3: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-B%20planned%20C3-1793135200794-1799398.log
check B C3 existing case: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-B%20C3%20existing%20case-1793135235864-1807370.log
```

No base-red retry or filing applies: this is the leaf's own new proof mapping and test name. The criterion result itself is green in the full-file run.

## Scope and behavior

Reviewed all six changed files against brief criteria 1–5, design Q4 and plan D1–D10. The transient target is derived again inside the existing lease/progression locks. It is never persisted as awaiting approval. The shared transition checks phase identity, approval_required, entry binding, missing entry time and intake constraints, records skipped, advances once and arms the next manual gate. No-gate approval returns without deriving a target. Existing stopped/stale gate checks remain. The prompt still runs deliverableRefusal before resolution. No product defect found.

Opened `docs/reference-index.md`, the Hooks and Workflow area entry points, and both checkpoint control documents. The two changed SKIP statements describe the new behavior. No AREA.md changed. No lesson removal or runner/configuration changes occur in this diff.

The implementation duplicates the existing readEffectivePhaseSnapshot read sequence in the new read-only probe rather than calling that helper. This does not establish a concrete consequence today and is not a finding.

## Verification

The current-head full-file proof has 15 passing tests, including all new cases and the existing stopped, stale-entry and deliverable refusals. The test commit precedes product changes, and no later commit edits that test or its fixtures/helpers. No test was skipped, filtered out of the full-file proof or disabled by configuration changes.

```text
check post-pick unit T: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-post-pick%20unit%20T-1793135070913-1757255.log
check B planned C1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-B%20planned%20C1-1793135201100-1799397.log
check B planned C2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-B%20planned%20C2-1793135201296-1799396.log
check B planned C4 rendered pipe: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-B%20planned%20C4%20rendered%20pipe-1793135219970-1805726.log
check post-pick unit D docs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-post-pick%20unit%20D%20docs-1793135073362-1759143.log
```

Read back all five logs. B's planned C1 command ran 2 tests, C2 ran 10, and C4 ran both stopped/stale-entry cases. An initial literal execution of the Markdown table's escaped `stopped\|previous phase entry` matched zero tests. The table escape renders as `stopped|previous phase entry`, which ran both intended cases successfully. That Markdown escape is not a finding.

Read back the recorded baseline red (C1 refuses instead of advancing), both deliberate-break reds (non-checkpoint advancement and approval_required bypass), and the adjacent-suite green (124 tests). They support the reported behavior and negative checks.

```text
check baseline red unrun checkpoint: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-baseline%20red%20unrun%20checkpoint-1793134668880-1650872.log
check b1 non-checkpoint derivation break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-b1%20non-checkpoint%20derivation%20break-1793134649659-1644991.log
check b2 approval_required transient break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-b2%20approval_required%20transient%20break-1793134661574-1648795.log
check adjacent checkpoint suites: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-adjacent%20checkpoint%20suites-1793134699826-1652513.log
```

Configured checks: completed leaf verify receipt `a24f0288-f1a1-4c99-ab7d-765abce35cf8` records the reviewed head, setup 0 and cheap 0, with an end timestamp. Read its cheap log. No rerun of the configured suite was needed on unchanged code.

```text
check B current receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-B%20current%20receipt-1793135235821-1807371.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-cheap-1793135103879-1761239.log
```

An initial receipt-location lookup used a nonexistent `.git/akrogon` directory and exited 2. Source inspection located the actual `issues/verify-runs.jsonl`; the subsequent lookup above confirmed the green receipt. This was a review lookup error, not a failed product check.

## Test-Change trailers

Listed `<target>..HEAD` trailers using target = the recorded base and applied `src/test-files.ts` from the installed akrogon source. Only `.claude/hooks/tests/checkpoint-skip.test.ts` matches the old-test-file rule.

Commit `5511684def5e50a09657fd3ede7ae61c4cca1810`:

> Test-Change: .claude/hooks/tests/checkpoint-skip.test.ts — deletes the outdated 'SKIP with no live gate refuses' expectation (unrun checkpoint now advances per design), adds six transient-target cases plus APPROVE-with-no-gate, and gives blueprintState an extras arg for omitEnteredAt/selectedExtensionIds.

Accepted. Brief criterion 1 and the design's standing-design section explicitly replace the old valid-unrun-checkpoint refusal with advancement. New cases cover criteria 1–3. Existing stopped/stale-entry and deliverable regression expectations remain. The product and docs commits change no old test files and require no trailers.

## Operator actions

None. No credentials, paid calls or live external actions required.

## 2026-10-27 check.repair

Read both initial reviews for head `1d905dbc19603dba8eeb018560e083dab18396ff`. A has no Fixes. B's F1 is the only Fix and requires a proof-command correction, which check.repair assigns to A. No B-repairable Fix or operator action remains. No code, tests, plan or design changed, and no commits were made. Earlier passing proofs and the green configured-check receipt remain applicable to the unchanged head. Tests were not rerun for this handoff.

```text
check B repair inputs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-B%20repair%20inputs-1793135305769-1851324.log
```

## Handed to A

- **F1:** Correct C3's `-t 'no gate'` proof command to select the existing no-live-gate approval case and record the proof-command equivalence evidence in `implementation/report.md`. Exception: needed proof-command correction under plan-issue plan.synthesis. No test expectation change is required.

## 2026-10-27 check.review re-check after check.fix

Prior reviewed base: `8d960a4616dfd261e9e10b00b35160f2b9133134`.
Prior reviewed head: `1d905dbc19603dba8eeb018560e083dab18396ff`.
Handed-off base: `ab3d72c2018bd13761f1ab8038ed583fd93544d3`.
Reviewed head: `20fddb4c213f0e48efd4d96f372bed790e2fa344`.
Verdict: **fix**, F1 remains partially unresolved.

B computed `git range-diff 8d960a4616dfd261e9e10b00b35160f2b9133134..1d905dbc19603dba8eeb018560e083dab18396ff ab3d72c2018bd13761f1ab8038ed583fd93544d3..20fddb4c213f0e48efd4d96f372bed790e2fa344`. All three leaf commits compare equal, with no added or changed patch or conflict resolution. Main's changes are outside this repair review. No documented product behavior changed in the repair. No AREA.md, test, helper, fixture or runner changes were introduced by the repair. The rebased test commit `7d3e2ede81f3eb8157843c502a647a5af7f203c8` retains the previously accepted Test-Change trailer verbatim. No new trailers require judgment.

**F1 — Command corrected, equivalence evidence incomplete.** The updated plan selects the existing C3 case with `-t 'no live gate'`. Read-back confirms A's corrected-command run passes that single test and the post-rebase full-file run passes all 15 tests. The correction record names the old/new commands and reason. However, its claim that b1/b2 establish the deliberate-break guard is unsupported: those logs run only the non-checkpoint SKIP and approval_required SKIP cases respectively, with 14 tests filtered out in each. Neither executes the C3 approval case or breaks no-gate approval. Consequently, the repair's new equivalence record does not establish the deliberate-break condition requested in F1 and required by plan.synthesis. This is missing repair evidence, not a product failure or a demand for a corrected-command red on the rejected head.

A must record a temporary product break that makes no-gate approval advance or arm a gate, run the corrected C3 command and capture that case failing, restore the product, then capture the corrected command passing. Keep the existing test and expectations. No new proof machinery is needed. This remains a proof-command correction/evidence handoff to A.

Verification evidence read back with `akrogon log`:

```text
check B repair range diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-B%20repair%20range%20diff-1793135409169-1943437.log
check corrected C3 no live gate: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-corrected%20C3%20no%20live%20gate-1793135349263-1900819.log
check post-rebase full file: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-post-rebase%20full%20file-1793135356287-1910757.log
check b1 non-checkpoint derivation break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-b1%20non-checkpoint%20derivation%20break-1793134649659-1644991.log
check b2 approval_required transient break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-b2%20approval_required%20transient%20break-1793134661574-1648795.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-cheap-1793135377672-1915233.log
```

The current-head completed leaf receipt `92b7e61c-4ca4-401f-a391-264b56783b3b` records setup 0 and cheap 0. No current checks are red, and no retry or base-red filing applies. No additional test rerun is needed to establish this missing recorded proof. No operator actions or new Nits.

## 2026-10-27 check.repair after re-check

Read the latest re-check finding for head `20fddb4c213f0e48efd4d96f372bed790e2fa344`, the current plan and implementation report. F1 is the only open Fix. The earlier correction fixed the filter but cited SKIP-only runs for the separate no-gate approval guard. The missing item is a C3 recording using existing proof machinery, which check.repair explicitly assigns to A. No B-repairable product defect or operator action remains. The worktree is clean and the head is unchanged. No code, tests or plan edits, commits or test reruns were made in this handoff.

## Handed to A

- **F1:** Record the existing corrected C3 command (`bun test --isolate --timeout=30000 ./.claude/hooks/tests/checkpoint-skip.test.ts -t 'no live gate'`) failing after a temporary product break that makes no-gate approval advance or arm a gate, restore the product, record the command passing, and replace the unsupported b1/b2 equivalence claim in `implementation/report.md` with these logs. Exception: proof-command correction and missing recording through the existing Bun sandbox harness. Keep the test and expectations unchanged.

## 2026-10-27 final check.review re-check

Base: `ab3d72c2018bd13761f1ab8038ed583fd93544d3`.
Prior and current reviewed head: `20fddb4c213f0e48efd4d96f372bed790e2fa344`.
Verdict: **ready**. F1 closed. No open Fixes, B-held Nits or operator actions.

The correction record now replaces the unsupported b1/b2 claim with a C3-specific deliberate break. It describes temporarily allowing the prompt handler to target an unrun checkpoint on APPROVE and allowing approval past the transition's no-gate return. Read-back confirms the corrected command executes the existing C3 case and fails on the resulting approval reply. After restoration, the same command executes that case and passes all five assertions. This satisfies the proof-command equivalence guard without changing the test or its expectations. The unsuccessful transition-only break is explicitly distinguished from the successful proof, rather than presented as a red result.

The worktree is clean, HEAD is unchanged and the repair diff from the prior reviewed head is empty. Recomputed the recorded refresh range-diff: all three original leaf patches remain equal. No new commits, Test-Change trailers, AREA.md edits, runner changes or documented behavior changes require review. The previously accepted trailer on rebased test commit `7d3e2ede81f3eb8157843c502a647a5af7f203c8` remains accepted.

Evidence read back with `akrogon log`:

```text
check c3 break no-gate approval v2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-c3%20break%20no-gate%20approval%20v2-1793135514741-1976344.log
check c3 restored green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-c3%20restored%20green-1793135519721-1978290.log
check B final repair scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-B%20final%20repair%20scope-1793135551425-1992111.log
```

The completed current-head leaf receipt `92b7e61c-4ca4-401f-a391-264b56783b3b` remains green (setup 0, cheap 0). Earlier full-file proof remains applicable to the unchanged restored head. No repeated suite run or base-red disposition is needed. No reusable Nit remains to record.

## 2026-10-28 merge wake=red

Attempt: `7f00cb6f-3409-4eaa-bf33-9d8f242d8f0d`.
Rebase target: `713182777f99969486c04b98fb63b62845edf1c7`.
Prior reviewed head: `20fddb4c213f0e48efd4d96f372bed790e2fa344`.
Applied/tested top: `3dacef9c6a68cc8f328958cf665dfd3fa90596f2`.

The command applied a clean rebase. B's range-diff shows all three leaf patches equal to the reviewed patches. The worktree is clean; B made no code changes, fetch, rebase or commits.

Initial merge verify `a2c16133-c55b-4df5-bbcc-a459b0c5a509` ran configured command `bun run framework:verify` and exited 1. Read the kept log:

`/home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-verify-1793148752803-401709.log`.

Its only failing test was `root-state-guard > process-group SIGTERM prints the stage line and re-raises the signal` in `.claude/hooks/tests/run-with-root-state-guard.test.ts:518`: expected signal `SIGTERM`, received `null`. Hooks summary: 4593 pass, 1 fail. This test launches `run-verify-stages.ts` against a temporary sleep script and signals its process group. None of the six leaf paths changes that runner, fixture or test. The failure has no plausible cause in this leaf's diff.

Under the merge retry rule B launched `akrogon verify --attempt 7f00cb6f-3409-4eaa-bf33-9d8f242d8f0d` on the unchanged top, run `8875875a-4d5a-4ba4-ae49-a4dce3a705c2`. The retry's hook suite passes all 4594 tests, including the previously failing SIGTERM case. Full merge verification is still running at this entry; no merge status is claimed yet.

Read the completion owner's `ISSUE.md` and all five leaf briefs under `progression-evidence`. A preliminary lookup for a parent `brief.md` exited 1 because this owner uses `ISSUE.md`; the subsequent owner read succeeded. This was an artifact lookup error, not a product check.

### Merge retry result

`akrogon verify --attempt 7f00cb6f-3409-4eaa-bf33-9d8f242d8f0d` exited 0: `verify merge 3dacef9c6a68cc8f328958cf665dfd3fa90596f2: green`. Completed receipt `8875875a-4d5a-4ba4-ae49-a4dce3a705c2` records setup 0 and `bun run framework:verify` exit 0 on the same head/tree as the red run. Read the green log back and confirmed the same SIGTERM test passed and the hook suite completed all 4594 tests. No repair was made.

Disposition: **inconsistent**. Initial red log: `implementation/check-verify-1793148752803-401709.log`; green retry log: `implementation/check-verify-1793150028844-676831.log`. No known-red comparison or base-red issue filing applies to a green retry. No advisory failures or operator actions.

A final poll of the temporary capture path after verify completed found it already consolidated away; the permanent green log above was read successfully instead. This was a log lookup error and does not affect the completed receipt.

`akrogon phase unrun-checkpoint-skip merged --slot B --check --attempt 7f00cb6f-3409-4eaa-bf33-9d8f242d8f0d` returned `ok`, accepting the green receipt, ancestry and trailers for tested head `3dacef9c6a68cc8f328958cf665dfd3fa90596f2`.
