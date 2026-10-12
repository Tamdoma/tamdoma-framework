# Slot B review — 2026-10-12

Verdict: fix
Base: c4d58d025807cae12dd0ca661ef2abcf6907c00f
Reviewed head: 90c3216ad97abf671c7e97a42f2ac5d4b4b702f0
Initial review, blind. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. Code worktree was clean and no code was changed or committed during review.

## Fixes

### F1 — Recovery overwrites a record already written before rename

Location: `.claude/hooks/infrastructure/shared-promotion.ts:286`.
Real source: the new writer writes promotion.yaml before mkdir/rename. An interrupted completion or a filesystem failure between that write and rename leaves its record in the local root, and the operator runs the documented recheck. `ensureSharedPromotion` unconditionally calls `writePromotionMetadata` again.
Consequence: the original promotion record is replaced, including its timestamp and any existing consumers. This violates plan D3's write-only-if-absent rule and its byte-preserving repair contract.
Evidence: `implementation/review-B-probes.log`, probe `pre-rename record survives a recovery completion`, exits 0 from the real recheck but changes promoted_at and replaces consumers with `[]`. The consumer fixture illustrates all bytes lost by the same unconditional writer. The reachable interruption alone proves the timestamp overwrite without requiring a producer to invent consumer entries.
Required change: preserve a promotion.yaml already present in the local root before completing its rename. Add the smallest regression at that recovery boundary.

### F2 — Refusal of a moved destination without a valid record omits its conflicting shared path

Location: `.claude/hooks/posttool/posttool-core.ts:215-234`.
Criterion source: brief criterion 3 expressly includes a shared destination whose record is missing or foreign and requires refusal with conflicting paths.
Consequence: when the local root is gone, the record probe returns null and ordinary local-path verification blocks before promotion's conflict diagnosis runs. The recovery output reports missing local outputs and generic `completion still blocked`, omitting the shared destination and its metadata conflict. The operator cannot identify the conflicting root from the recovery result. Both roots and the phase remain unchanged, but the required diagnostic does not hold.
Evidence: `implementation/review-B-probes.log`, probe `moved destination without a record reports both conflicting roots`: exit 1, missing local paths, no `.spec/shared/deliverables/design/tokens`. Reproduce by moving the fixture's artifact directory to the shared root without promotion.yaml, retaining its claimed dispatch, then invoking the real recheck. The existing bare-root case leaves local artifacts present, so it does not catch this criterion scenario.
Required change: diagnose invalid existing shared destinations with both canonical roots even when local-path verification fails, without accepting or mutating those destinations.

### F3 — Eligibility is checked before the lock, allowing duplicate successful replays

Location: `.claude/hooks/scripts/recheck-completion.ts:115-142`.
Real source: two operator invocations of the documented recheck for the same failed/cut-off completion overlap. Both read the claimed dispatch and pass eligibility before either acquires the lease lock. The second later calls completeDispatch with the stale record after the first has advanced and pruned it.
Consequence: completion checks and promotion marker repair run twice, and both commands return success. The second prints `stale-phase-completion` but still returns 0 because the phase differs from its old phase. This violates criterion 6's already-passed refusal with unchanged state and D9's phase-left refusal, and the lease lock does not protect the eligibility decision.
Evidence: `implementation/review-B-probes.log`, probe `two simultaneous rechecks refuse the already-completed second replay`: statuses `[0, 0]` instead of one success and one refusal. The probe holds the real lease lock while launching two real CLI processes, then releases it to reproduce the scheduling window. The second output contains both stale-phase refusal and `step 'promote' completed`.
Required change: resolve the current record and evaluate eligibility under the same lease lock as replay, apply the phase-left refusal to every blueprint record, and determine success from this replay's result rather than another invocation's phase change.

### F4 — Required behavior proof is absent for the final tests

Location: `implementation/report.md`, verification evidence and plan/design proof requirements.
Criterion/check source: standing design requires criterion 1 fail-before/pass-after and a deliberate break proving each new behavior in criteria 2–6. The check-issue test-proof rule requires current proof after fixture/helper changes.
Consequence: the report contains green commands but no deliberate-break evidence for criteria 2–6. Plan-synthesis reds were captured before the fixture corrections in e4614a239, 32c4cb0d1, and 90c3216ad, so they do not establish current criterion 1 fail-before proof. Also criterion 2's tests seed a claimed record and move directories, rather than exercising the specified real failed/cut-off completion then recheck sequence. These gaps matter to the acceptance proof, as F2 and F3 demonstrate outcomes the green suite misses.
Required change: record current criterion 1 red on the base and green on the repaired head, plus one deliberate break turning the corresponding current test red for each new behavior criterion. Prove the criterion 2 failed/cut-off completion-to-recheck sequence through the real boundary. Existing proof machinery is present, so this is missing evidence, not a missing-machinery stop.

## Verification and scope

- Read brief.md, plan.md, design.md, implementation/report.md and the skill's ponytail.md before reviewing the full base-to-head diff and affected callers.
- Read the live verification and invoke-contract documentation. Filesystem promotion and the recheck command are documented. F2 concerns their reachable recovery behavior. No AREA.md changed and no lesson was removed. No merge-check script changed.
- Ran the configured dependency setup under the install lock successfully.
- Ran `bun test ./.claude/hooks/tests/promotion-recheck.test.ts ./.claude/hooks/tests/shared-promotion.test.ts` on reviewed head: exit 0, 22 pass, 0 fail, recorded in `implementation/review-B-targeted.log`.
- Ran the three additional boundary probes through real CLI processes: exit 1, 0 pass, 3 fail, recorded in `implementation/review-B-probes.log`. These failures arise in changed behavior, so no known-red comparison applies. Temporary probe source and fixtures were removed.
- Inspected saved parity, contracts, test_changed, selftest and cheap evidence. Logs were written after the latest commit; selftest reports 3710 pass / 0 fail. Planned selftest coverage was not skipped or disabled. The report's shared-promotion count says 14, while the current combined run totals 22 with 13 recheck cases. The count mismatch does not independently block.
- No new configured checks were needed beyond the current boundary rerun and focused concerns. No merge_checks command was run.

## Test-Change trailers in base..HEAD

Rule read from `/home/ivan/Work/infra/akrogon/src/test-files.ts` because this framework checkout has no src/test-files.ts. Both test paths match the rule.

1. ea3f723c1733ea147a6e13d850e8c229adcf958d: `.claude/hooks/tests/shared-promotion.test.ts adds a record-matching cut-off case asserting consumers entries and promotion.yaml bytes survive repair; promotion repair logic unchanged`. Accepted: new case implements brief criterion 4, no old expectation deleted.
2. e4614a239542e6d3336e101e7358390287bb66f5: `.claude/hooks/tests/promotion-recheck.test.ts seeds .hook-state.json under .spec/workspaces/site/orchestrator (where activeWorkspace() resolves state) plus a session-lease.json entry; previously the dispatch record was invisible to the completer so criterion 1 could never run; no existing expectation changed`. Accepted: actual workspace-state and session-lease contracts require this fixture wiring. It invalidates reliance on earlier fixture proof.
3. 32c4cb0d12c3d81048428f0f40b0d5dbfdbf5348: `.claude/hooks/tests/promotion-recheck.test.ts drops claimed_at from the two posttool-path seeds (a claimed record is refused by the strict claim gate, so those cases must run the completer on an unclaimed record); no existing expectation changed`. Accepted: claimDispatch is the real first-completion boundary. Outcome assertions remain.
4. 90c3216ad97abf671c7e97a42f2ac5d4b4b702f0: `.claude/hooks/tests/promotion-recheck.test.ts asserts absence of a newly admitted record instead of claim preservation after the advance prunes the departed phase's record; no existing expectation changed`. Accepted: checkedProgression deletes departed-phase records, so requiring that pruned claim to survive contradicted the live boundary. The revised assertion is weaker, but retaining a deleted record is not a criterion.

No Nits or operator actions. Requested destination: check.repair.

## check.repair — 2026-10-12

Repair start: 90c3216ad97abf671c7e97a42f2ac5d4b4b702f0.
Repair head: 9e99aa788a0e4bdf845376532752a0dd473bae06.
Read both initial reviews. Review A has no Fixes. No operator actions are open. No plan or design file was edited.

### Repaired findings

- F1: reproduction commit e83a7349c, fix commit 80d280707. The real recheck preserves the local pre-rename record byte-for-byte by writing metadata only when absent. `bun test ./.claude/hooks/tests/promotion-recheck.test.ts --test-name-pattern 'written before the rename'`: before fix exit 1, 0 pass / 1 fail; after fix exit 0, 1 pass / 0 fail. Evidence: `implementation/repair-B-F1-red.log` and `implementation/repair-B-F1-green.log`.
- F2: reproduction commit 4d56e960e, fix commit b2df7bd40. Failed verification now emits a read-only shared-conflict diagnostic with both canonical roots when the destination exists without a matching record. Verifier-before-promotion ordering remains as planned. `bun test ./.claude/hooks/tests/promotion-recheck.test.ts --test-name-pattern 'moved destination lacks'`: before fix exit 1, 0 pass / 1 fail; after fix exit 0, 1 pass / 0 fail. The test also proves unchanged roots, artifacts and phase. Evidence: `implementation/repair-B-F2-red.log` and `implementation/repair-B-F2-green.log`.
- F3: reproduction commit 587791660, fix commit 9e99aa788. Record lookup, eligibility, replay and result inspection now hold the same lease lock. Every blueprint record is refused once its phase has left, including blocked and stale-uncompleted records. The second overlapping command sees the current/pruned record instead of replaying a stale snapshot. `bun test ./.claude/hooks/tests/promotion-recheck.test.ts --test-name-pattern 'concurrent rechecks'`: before fix exit 1, statuses [0, 0]; after fix exit 0, statuses [0, 1]. Evidence: `implementation/repair-B-F3-red.log` and `implementation/repair-B-F3-green.log`.

Each behavior Fix has its own reproduction commit and separate product fix commit. Each changed existing test file carries a Test-Change trailer naming its finding's source. Only reproduction tests were added.

### Handed to A

- F4: missing current fail-before/deliberate-break acceptance proof and the planned real failed/cut-off completion-to-recheck sequence. Required planned proof units belong to A under check.repair. Evidence machinery already exists, so this is not a missing-machinery stop. Complete this on the repaired head, including criterion 1 base-red/current-green and one deliberate break for each new-behavior criterion 2–6, without treating B's regressions as a replacement for acceptance proof.

### Verification

- `bun run hooks:typecheck`: exit 0.
- `bun test ./.claude/hooks/tests/promotion-recheck.test.ts ./.claude/hooks/tests/shared-promotion.test.ts`: exit 0, 25 pass / 0 fail on repair head; `implementation/repair-B-targeted.log`. This runs current cases for every done-criterion, plus F1–F3. F4's proof gap remains handed to A.
- Configured checks: parity, contracts, test, cheap and test_changed exited 0. Selftest first exited 1 on an unrelated scratch-isolation unit and checkout guard while test_changed created ignored renderer output. One identical-command retry after the sibling run finished exited 0. Comparison: `comparison-B-selftest.json` records the original command/args/cwd, material scheduling difference, each failing unit and both complete logs. Marked inconsistent; no base run was needed. The leaf diff does not touch that unit, renderer fixtures or the checkout guard. No unrelated test/code fix was made.
- No merge_checks command was run. No temporary helpers were created. No reusable Nit remains from B's review.

Configured check logs on repair head:

- parity: `implementation/check-parity-1791820719397-1438900.log`.
- contracts: `implementation/check-contracts-1791820718645-1438897.log`.
- test: `implementation/check-test-1791820719679-1438898.log`.
- cheap: `implementation/check-cheap-1791820725767-1438899.log`.
- selftest: `implementation/check-selftest-1791821089054-1835538.log`.
- test_changed: `implementation/check-test_changed-1791820994437-1440608.log`.

Selftest retry output is also saved as `implementation/repair-B-selftest-retry.log`. Required regression reds are in their individual F1–F3 logs and were not compared as unrelated failures. Verification does not close F4.

Selftest retry: 3713 pass / 0 fail. Removed the newly created renderer directories listed by the first-run checkout guard and the new Python __pycache__ from test_changed. Tracked worktree is clean and diff whitespace check passed. Next requested phase: check.fix for A to complete F4.

## check.review re-check — 2026-10-12

Verdict: fix.
Prior reviewed base: c4d58d025807cae12dd0ca661ef2abcf6907c00f.
Prior reviewed head: 90c3216ad97abf671c7e97a42f2ac5d4b4b702f0.
B repair handoff head: 9e99aa788a0e4bdf845376532752a0dd473bae06.
Reviewed head: db34a05bba10a16125d2b576b1dbc25e8e4ced29.
No branch refresh was recorded or observed. Reviewed only the repair diff and new proof. No code changes or commits were made during re-check.

### Earlier findings

- F1 resolved: metadata writes remain conditional on absence, with the current pre-rename record regression green.
- F2 resolved: invalid moved destinations still emit the read-only diagnostic with both canonical roots; its regression is green.
- F3 resolved: lookup, eligibility, completion and success inspection remain inside one lease lock; concurrent replay regression is green.
- F4 partially resolved, still blocking: current criterion 1 base-red/head-green evidence, the real blocked-completion-to-recheck sequence, and deliberate-break evidence for criteria 2, 3 and 6 are present. The two remaining gaps follow.

### F4 remaining acceptance-proof gaps

Criterion/check source remains the original F4 finding and standing design's deliberate-break requirement for each new-behavior criterion. No new product defect is being added on re-check.

1. Criterion 4 requires consumer entries on an already completed promotion to survive recheck. `implementation/proof-A-c4-break.log` shows `recheck over a completed promotion keeps consumers entries unchanged` still PASSING under the break. The relevant failure is the pre-rename-record regression, which proves D3/F1 instead of the completed shared-record repair path. Its other failure is `Could not read handoff: .../consumed.json`, a fixture/setup failure, not consumer rewriting. The report's claim that two consumers-preservation cases went red therefore does not prove criterion 4. Required: a break that actually violates byte-preserving repair of the existing shared promotion record and makes its current consumer-preservation test red, followed by restored green evidence.
2. Criterion 5 requires a completion blocked by the old staging failure (completed_at present, no completion_outcome stamp, artifacts/record/marker already shared) to advance on recheck. `implementation/proof-A-c5-break.log` instead blanks the recovery notice command and fails `promotion failure notice names the recheck command for the step`. That proves the notice part of criterion 6. Required: a deliberate break of legacy-record recovery that turns the current `step blocked by the old staging failure completes on recheck` test red, then restored green evidence.

These are unresolved parts of F4, not missing proof machinery or operator actions. They remain verification work for A.

### Repair diff and verification evidence

- A's only new code commit is db34a05bba10a16125d2b576b1dbc25e8e4ced29, adding the real first completion blocked by an occupied destination, clearing the obstruction, and running the real recheck against that record. It adds assertions without changing old expectations. Its Test-Change trailer cites criterion 2 and that real completion boundary. Accepted.
- Also confirmed B repair trailers: e83a7349c cites F1's interrupted pre-rename record, 4d56e960e cites F2/criterion 3's invalid moved destination, and 587791660 cites F3's overlapping operator commands. Each adds a reproduction test with a cited source; no old expectation is weakened or removed.
- `proof-A-c1-base-red.log` includes the unchanged criterion-1 failure and diagnostic evidence identifying ignored .spec staging on base. `proof-A-c1-green.log` proves that case on head.
- `proof-A-c2-break.log` fails the new actual blocked-completion-to-recheck sequence on a refused blocked record. `proof-A-c3-break.log` fails the required conflict-path assertion. `proof-A-c6-break.log` fails already-passed refusal. Accepted as evidence for those criteria.
- `proof-A-all-green.log`: 26 pass / 0 fail, both leaf test files. `proof-A-selftest.log`: 3714 pass / 0 fail, full planned hooks:selftest command. These logs postdate the new test commit. No additional rerun was needed to assess the two evidence gaps.
- Tracked worktree is clean; repair diff whitespace check passes. No AREA.md, docs, runner configuration or lesson removals in this repair. Prior documented behavior is unchanged. No reusable Nit or operator action.

Requested destination: check.repair, with only F4's remaining acceptance proof to hand back to A.

## check.repair handoff — 2026-10-12

Head: db34a05bba10a16125d2b576b1dbc25e8e4ced29. Read the latest re-check entry: F4 is the only open Fix. No doable B product repair, missing evidence machinery, or operator action exists. No code, test, plan or design file was changed, and no commit was made.

### Handed to A

- F4: repeated missing acceptance proof, handed to A under the plan-correction/required-planned-proof rule. Reconcile the criterion-to-proof mapping in the report: criterion 4 needs an actual break of existing shared-record consumer preservation, and criterion 5 needs an actual break of unstamped legacy completion recovery. Run the respective current boundary test red under each break, restore product code, then record green results and accurate proof descriptions. The previous re-check entry names the misleading logs and exact missing outcomes. Already accepted proof for the other criteria need not be repeated.

### Verification

No source change since the reviewed head. Reused current `proof-A-all-green.log` (26 pass / 0 fail) and `proof-A-selftest.log` (3714 pass / 0 fail); these do not close the two F4 deliberate-break gaps. No test or check rerun was warranted for this artifact-only handoff. Tracked worktree is clean. No reusable Nit remains, and no merge_checks command was run.

Requested destination: check.fix.

## check.review final re-check — 2026-10-12

Verdict: ready.
Prior and current reviewed head: db34a05bba10a16125d2b576b1dbc25e8e4ced29.
Base remains c4d58d025807cae12dd0ca661ef2abcf6907c00f. No branch refresh, new commit or source diff since the prior re-check. This pass reviewed only the replacement F4 proof and report corrections. No code or test file was changed and no commit was made.

F4 resolved:

- `implementation/proof-A-c4-break.log` now fails the completed-promotion consumer-preservation test on the actual shared repair path. Its diff explicitly shows the existing `workspace: shop` consumer and consumed_at being replaced by `consumers: []`. This is the criterion 4 failure previously missing.
- `implementation/proof-A-c5-break.log` now fails the old-staging-failure test on its completed_at-present, unstamped legacy dispatch. The broken eligibility refuses it with exit 1 instead of completing it. This is criterion 5, rather than the recovery notice.
- Report mappings now describe those actual breaks. The notice break is separately labelled as criterion 6 evidence. Accepted proof for criteria 1, 2, 3 and 6 and the real completion-to-recheck sequence remains unchanged.
- Both replacement red logs postdate the earlier green logs, so B supplied current restored-product green evidence: `bun test ./.claude/hooks/tests/promotion-recheck.test.ts ./.claude/hooks/tests/shared-promotion.test.ts`, exit 0, 26 pass / 0 fail, 97 assertions. Saved in `implementation/recheck-B-final-green.log`. The configured frozen dependency setup ran under the install lock first.

F1–F3 remain resolved. Prior full current-head selftest evidence is 3714 pass / 0 fail; no source or test helper changed, so no broad rerun was warranted. Tracked worktree is clean and no deliberate break remains. No additional Test-Change trailers, changed AREA.md files, documented behavior changes, lesson removals, new defects, reusable Nits or operator actions exist in this artifact-only repair.

Requested destination: merge.

## merge attempt — 2026-10-12

Attempt: 1cce574a-6888-4b47-959d-3ae3cd2d4dc0.
Batch base: c4d58d025807cae12dd0ca661ef2abcf6907c00f.
Requested and observed top: db34a05bba10a16125d2b576b1dbc25e8e4ced29.
Applied stack, no carried members. Worktree initially clean. No fetch, rebase or commit was performed.

All configured checks are covered by the merge verify command, so no separate checks were run. Running the configured merge_checks.verify with its frozen setup under the install lock and own-modules guard. Full output is saved in `implementation/merge-B-verify.log`; terminal result follows before the merge stamp.

Read the leaf's brief, plan, implementation report and reviews and the shared-promotion issue/phase-lifecycle epic indexes. This batch can close shared-promotion's only leaf; other phase-lifecycle issue leaves remain open. No live API probes or fixtures are required by this leaf.

Merge verification completed: configured merge_checks.verify exited 0 on db34a05bba10a16125d2b576b1dbc25e8e4ced29. Log: implementation/merge-B-verify.log. No retry, base comparison, advisory failure or source edit was needed. Removed the generated Python __pycache__; tracked worktree remains clean.

`merged --check --attempt 1cce574a-6888-4b47-959d-3ae3cd2d4dc0` returned `ok`, recording the tested top. Exact verification argv and revisions are saved in `implementation/merge-B-command.json`. Completion brief: shared-promotion/promotion-without-git/brief.md, read in this session; no carried-member completion owners exist.
