# Review B: repair-before-halt

Date: 2026-10-22. Phase: check.review. Verdict: **fix**.

Base: `1e3ac76d0790e53279f10e00ac5f8493c8a42bef`.
Reviewed head: `3dc236c3c0684c466f0636d0388275e4ccf8ad88`.
Initial blind review. Debate is disabled, so no positions or rebuttal artifacts are expected. No peer review was read. No code was changed or committed.

## Fixes

### F1: Prose wording assertions violate the review contract

Location: `.claude/hooks/tests/repair-rule-text.test.ts:27-174`.

Actual source: the planned `bun test ./.claude/hooks/tests/repair-rule-text.test.ts` command and the repository's `hooks:selftest` command, which discovers this file under `.claude/hooks/tests`. The final criterion run executed all 18 cases and 53 assertions. Assertions require phrases such as `produced by an agent`, `fresh handoff`, `residue triage`, `exactly one receipt`, `re-emit`, and even the fragment `revalidat`. These are instruction prose, rather than commands or literal machine references.

Consequence today: the claimed proof of C1-C5 and C7-C10 mechanically judges wording instead of the instruction's meaning. For example, the C8 whole-skill test proves only that `repair` occurs somewhere in the file. The C1 test does not establish all four repair conditions despite claiming that result. The same assertions also reject equivalent instruction wording. This directly violates the supplied AGENTS.md Function over form rule and check-issue's explicit rejection of prose/output wording tests except literal commands, numbers and fixed references. Green token checks do not resolve that contract violation.

Required repair: remove the prose wording assertions, retain only useful checks of literal references, numeric bounds or structural contracts, and record a thinking review of each instruction criterion against the final text. Design Q6 permits instruction-direction review and does not require a model call. Update the plan/report proof mapping to describe the evidence actually used. This changes test expectations and the planned proof, so check.repair must hand it to A rather than rewriting it as B.

Evidence: `check review-tests: 0 implementation/check-review-tests-1792664601687-874816.log`; final proof read with `akrogon log implementation/check-repair-rule-text-final-1792664509465-865637.log` (18 pass, 0 fail, 53 assertions). `package.json:8` supplies the real discovery command, recorded in `check review-final-surface: 0 implementation/check-review-final-surface-1792664651817-875996.log`.

## Instruction and engine review

The instruction changes were read against every brief criterion, the binding design and plan, including the unchanged surrounding HALT runbook and cadence receipt branches. C1-C4 put the shared rule, pointers and producer dispatch before operator gathering. C5 names the planned retry pairs and builds one final receipt. C7-C10 retain operator-owned inputs, no partial provisioning, the backlink hand-edit ban, provider ranking/sourcing refusals and the purchase-facts exit-code distinction. No additional blocking instruction defect was established.

The engine source and proposal loader were traced from the real CLI to the ledger writer and log append. Retried proposal refusals precede those writes. The ledger writer invokes its mutation callback before its atomic write. The proposal boundary additions exercise real engine subprocesses and compare ledger/log hashes. No TypeScript product code changed. No AREA.md or index file changed. The changed instruction pages are the live documentation of the behavior, and their surrounding contracts and area/index entry points were read.

## Verification evidence

- C1-C5, C7-C10: final planned command log `implementation/check-repair-rule-text-final-1792664509465-865637.log`, read through `akrogon log`: 18 pass, 0 fail. Rejected as semantic proof for F1, with the instruction review recorded above.
- C6: final planned command log `implementation/check-proposal-boundary-final-1792664517780-865798.log`, read through `akrogon log`: 27 pass, 0 fail, including all 13 new cases covering the 15 retry pairs. These tests were committed before the instruction edits and were unchanged afterward.
- Plan-time red logs were read through `akrogon log`: `implementation/check-repair-rule-text-red-1792663922751-840736.log` and `implementation/check-proposal-boundary-break-3-1792664005479-850548.log`. The latter records the deliberate early log write causing 14 failures. Some failures encounter the malformed log's missing persona hashes before the expected refusal, as the plan already notes. This is not a new product defect in this diff.
- Configured check: implementation report records `akrogon verify` green on the reviewed head. Its kept cheap log `implementation/check-cheap-1792664549905-868085.log` was read through `akrogon log`. No planned tests were skipped, filtered or disabled by the diff, and no runner/configuration changed.
- No rerun was needed: the final targeted runs postdate the last changes to their tests and inputs, and review made no code changes. No live or paid operation was used.
- Review trace: `check review-diff: 0 implementation/check-review-diff-1792664594410-874600.log`; `check review-policy: 0 implementation/check-review-policy-1792664646911-875820.log`. The exploratory `review-contracts` command exited 2 only because its final rg glob named an absent script, not because a product check failed. The actual runner was then located in package.json.

## Test-Change trailers

Commit `fe4430d286a3435fb0b929434cbcb29f8e1b2e34` carries both trailers in the reviewed base..HEAD range:

1. `Test-Change: .claude/hooks/tests/repair-rule-text.test.ts plan.synthesis repair-before-halt: new doc-boundary pins for done-criteria 1-5 and 7-10 under design Q6 (no paid run; structural tokens plus stop-first deletions)`
   Judgment: new file, so no prior expectation was weakened. Its cited criteria explain intent but do not override F1's prohibition on prose wording checks.
2. `Test-Change: .claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts plan.synthesis repair-before-halt: criterion 6 adds per-pair refusal cases asserting ledger.json and drip-cadence.log.jsonl byte-unchanged; deliberate break (log write inside the site loop before validateSiteEntry) ran red and was reverted`
   Judgment: valid C6 source. Existing expectations were retained and the cases extend the existing real CLI boundary. The installed `src/test-files.ts` path rule matches this existing test file, and its trailer is present.

No operator action or reusable Nit is open.

## 2026-10-22 check.repair

Read both initial reviews against unchanged head `3dc236c3c0684c466f0636d0388275e4ccf8ad88`. A reports no Fixes. B's F1 is the only open Fix. No operator actions are open.

No B-owned repair remains: F1 requires corrections to existing test expectations and the planned criterion proof. The check-issue check.repair rule explicitly excludes both from B's repair authority. No code, tests, plan or design were edited, and no repair commit was made. Existing verification evidence remains on the same head, so no checks were repeated before this handoff.

Evidence: `check repair-context: 0 implementation/check-repair-context-1792664726117-878227.log` records the current artifacts, both reviews, clean worktree and unchanged head.

### Handed to A

- **F1**: Correct the prose wording assertions and C1-C5/C7-C10 proof mapping. Exception: correction of test expectations and a needed proof-command correction. Retain useful literal/structural checks, document the instruction review, and record the resulting proof correction and current verification in `implementation/report.md`.

## 2026-10-22 check.review after check.fix

Verdict: **fix**. F1 remains open.

Prior reviewed base: `1e3ac76d0790e53279f10e00ac5f8493c8a42bef`. Prior reviewed head: `3dc236c3c0684c466f0636d0388275e4ccf8ad88`. Current reviewed head: `b827e784afe4d7c9bf956fe749bc27bcc10709b5`.

Reviewed only the repair commit `b827e784a`, which changes `.claude/hooks/tests/repair-rule-text.test.ts`, plus the updated plan/report evidence. The report records no branch refresh, and the prior reviewed head is the repair commit's parent, so no range-diff is needed. No documented product behavior changed in this repair.

### F1 confirmation: prose pins remain and the repair adds another

The repair removes most original wording assertions and records a semantic instruction review, but introduces `expect(text).toContain('Hand-editing')` at line 152. It also retains `execution log` at line 31 and `hand-edit` at line 158. None is a command, number, filename, anchor, emitted code or other reference that runs literally. Calling these literal references does not change their function.

Actual source and consequence are recorded by A's own planned proof run: `check repair-rule-text-f1: 1 implementation/check-repair-rule-text-f1-1792664831009-880074.log`. That run failed at the lowercase `hand-edit` assertion while the unchanged subroutine already said `Hand-editing pulled run files stays forbidden.` A changed the assertion's capitalization and got green, rather than removing the prose assertion. This is a concrete instance of the F1 mechanism, not a hypothetical future rewording. The newly added capitalized assertion preserves the same failure mode on the final head. It violates the same Function over form and check-issue test contract cited in F1.

Required repair: remove positive prose pins, including `execution log`, `Hand-editing` and `hand-edit`, from this test. Keep meaningful literal-reference/structure checks and the recorded semantic review. Check every remaining assertion under that distinction, rather than treating a required instruction concept as a machine reference. The negative checks for deletion of brief-named obsolete lines are not the new defect identified here. Test expectation corrections still belong to A.

### Evidence and trailers

- `check recheck-context: 0 implementation/check-recheck-context-1792664901468-886150.log` records the reread brief/design/plan/report, clean worktree and repair head.
- `check recheck-diff: 0 implementation/check-recheck-diff-1792664906560-886264.log` records the repair diff and proof-correction rule. The report now distinguishes semantic instruction review from mechanical checks, which addresses that part of F1. The test command is unchanged. It does not yet establish the claimed removal of prose assertions.
- Read both A's interim red log above and final `implementation/check-repair-rule-text-f1-2-1792664836233-880231.log` with `akrogon log`. Final result: 18 pass, 0 fail, 71 assertions, on the repaired test. The interim red is an authored test failure, not an unrelated failing configured check, and is superseded by the final green run.
- Read configured cheap-check log `implementation/check-cheap-1792664873483-880545.log` with `akrogon log`. The implementation report records `akrogon verify` green on `b827e784a`. C6's prior 27-pass engine run remains applicable because no engine/test/fixture inputs changed. No checks were repeated during this review.
- Repair commit trailer: `Test-Change: .claude/hooks/tests/repair-rule-text.test.ts check.fix F1 (review-B.md): prose wording assertions violated the function-over-form contract; replaced with literal-reference pins`. The trailer cites the correct source for changing the existing expectations, but its description is only partially fulfilled for the reasons above. Earlier trailers remain judged in the initial entry.

No additional Fix, Nit or operator action was introduced. No code was edited or committed by B.

## 2026-10-22 check.repair, second pass

Latest reviewed head remains `b827e784afe4d7c9bf956fe749bc27bcc10709b5`, with a clean worktree. The latest re-check contains only F1. No operator action or B-owned Fix remains. No code was changed, no commit was made and no checks were repeated because this pass only hands off test expectation corrections.

The earlier repair missed the root distinction by treating instruction concepts as fixed machine references. Its case-sensitive hand-edit assertion was adjusted rather than removed. The next repair must inspect every assertion under that distinction and use the existing semantic review for prose requirements. Line correction to the re-check entry: the `execution log` array entry is at line 32, not 31.

Evidence: `check repair-round2-context: 0 implementation/check-repair-round2-context-1792664976564-887804.log` records the reread artifacts, latest finding, clean worktree and unchanged head.

### Handed to A

- **F1**: Remove the remaining positive prose pins (`execution log`, `Hand-editing`, `hand-edit`) and inspect the full test for the same mechanism. Exception: correction of test expectations, explicitly reserved for A by check.repair. Keep useful literal/structural checks and the semantic review, then run the changed test and configured verification on the committed repair head and update the report.

## 2026-10-22 check.review after second check.fix

Verdict: **ready**. F1 is resolved. No Fixes, Nits or operator actions remain.

Base: `1e3ac76d0790e53279f10e00ac5f8493c8a42bef`. Prior reviewed head: `b827e784afe4d7c9bf956fe749bc27bcc10709b5`. Reviewed head: `6a8e5a85b1857af3478ec38929567ba221ee7be7`.

Reviewed the single repair commit `6a8e5a85b` and its updated report. The prior reviewed head is its parent. The report records no branch refresh, so no range-diff is required. The worktree is clean. No documented product behavior changed, and no AREA.md, index, runner, helper, fixture or product file changed in this repair.

The repair removes all three remaining positive prose assertions identified in F1. The replacement `legit-marks-malformed` is an actual emitted refusal code (`build-disavow.ts:515`), and `CODE: <detail>` is the literal refusal-format reference in the diff subroutine. The full test was reread: remaining positive checks concern literal references, numeric bounds or section/routing structure. Negative checks retain the brief-named obsolete text deletions. Semantic instruction conformance remains supported by the recorded instruction review, rather than claimed from keyword presence. These changes resolve F1 without changing a brief outcome or design decision.

Evidence:

- `check recheck-round2-context: 0 implementation/check-recheck-round2-context-1792665094449-895953.log` records the reread brief/design/plan/report, repair diff, commit/trailer, clean worktree and reviewed head.
- `check recheck-round2-surface: 0 implementation/check-recheck-round2-surface-1792665102139-896098.log` records the full final test and the replacement references against the live instruction and script surfaces.
- Read `implementation/check-repair-rule-text-f1-r2-1792665030495-889980.log` through `akrogon log`: 18 pass, 0 fail, 70 assertions. The run covers the final changed test, with no later test/helper/fixture change. The planned command is unchanged, and the removed expectations are explicitly justified by F1. No cases or runner configuration were skipped or disabled.
- Read `implementation/check-cheap-1792665069894-890327.log` through `akrogon log`. The report records `akrogon verify` green on `6a8e5a85b`. The prior C6 engine proof remains applicable because its inputs are unchanged. No new checks were necessary during this review.

Repair trailer: `Test-Change: .claude/hooks/tests/repair-rule-text.test.ts check.fix F1 round 2 (review-B.md re-check): remaining positive prose pins removed after full-file audit`. Accepted: the changed existing test matches the test-file path rule, and the cited F1 finding justifies these expectation corrections. Earlier trailers retain their prior judgments.

No reusable Nit is held. No code was changed or committed by B.
