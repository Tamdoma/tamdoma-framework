# Review B

Date: 2026-10-29
Phase: check.review, initial blind review
Base: `dbeb9a1de9af1debb099c1b2defd47e2971e4d54`
Reviewed head: `d06041bdf0ae34c26c804bf8634a1a92c43c3a83`
Verdict: **fix**

## Findings

### F1 — Fix: criterion 4 does not exercise an already-completed cohort member

Location: `.claude/hooks/tests/phase-aware-residue.test.ts:544-557`.

Brief criterion 4 explicitly requires that a current-slot problem still blocks after its cohort member has completed and its bound build changes, with its own-skill rerun admitted. The test writes the c1 snapshot, accepts a c2 problem, rebuilds and checks blocking/rerun admission. It never completes c2, calls `runDecide` or seeds `cohort_tracker.completed`. Its comment claiming a closed cohort member is not matched by its setup. The other cohort test only changes entry timestamps. The progression tests exercise tracker completion but do not test residue admission after completion.

Source and consequence: real cohort progression records the first completed member in `cohort_tracker.completed` while leaving the slot current (`advance-phase.ts`'s `cohort-waiting` branch and the posttool cohort path). The missing case would allow a tracker-based history filter to free that completed member's stale acceptance without any existing assertion catching the criterion-4 failure. This is a missing explicitly named outcome, not an observed product defect.

Required proof: use the existing cohort fixture and real `runDecide` to complete the member that owns the accepted build-bound problem, assert it is completed while the slot remains current, then rebuild and assert unrelated dispatch blocks and its own phase/skill rerun admits. Run the amended criterion file after the last edit and show a deliberate violation of the completed-member rule makes this case red. No new runner or live action is needed. This missing-case correction belongs to A under check.repair's proof-case handoff rule.

Trace: `check review-b-final-evidence: 0 implementation/check-review-b-final-evidence-1793266200394-3385168.log` includes numbered lines 539-557. `check review-b-gap-check: 0 implementation/check-review-b-gap-check-1793266259632-3427242.log` locates the other tracker assertions and confirms the residue file has no completed-member setup.

## Scope and contracts

Read the brief, design, plan, implementation report, reference index, hooks/workflow area entries and the live residue-triage documentation before judging the implementation. No peer review was read or consulted. No code or test files were changed and no commits were made.

The product diff implements the planned shared history predicate, checked completed tuple, acceptance binding exemption, three Skill-admission filters and three reconciliation filters. Non-walk and unresolved contexts retain the existing checks. The close readers remain scoped to the current `from` phase after checked advancement, so the plan's decision to leave them unchanged is supported. The predicate does not consult the cohort tracker. No product defect was found by inspection.

The changed residue-triage documentation describes the new behavior. No `AREA.md` files changed. No lesson lines changed.

## Test-Change trailers

- `fa94a1cc1946e76ae1d7a515fd328433e008dcd1`: `Test-Change: .claude/hooks/tests/phase-aware-residue.test.ts rewrites the unaccepted-phase-A and bound-artifact tests which pinned the 2026-10-21 fix-location decision that binding checks apply in every phase; the closed-phase-history design supersedes it on #492/#493 evidence`
  - Accepted: the brief's criteria 1-3 and binding design explicitly replace those two old expectations. Other entry-time, cohort and unresolved-context guarantees remain asserted.
- `baf3b4cb8e760d0d6b00009602db7cab885d4522`: `Test-Change: .claude/hooks/tests/phase-aware-residue.test.ts wrong expectation order corrected; received "Effort failure for test-pr-effort (d-eff-unk): mismatch" with no finding block because the rule returns at the first blocking branch and the raw seed was hidden by the state cache`
  - Accepted: the kept failed run shows the newly seeded finding was not visible while the prior effort entry was. Invalidating the cache makes raw fixture writes visible. Moving the B control after the admission assertion prevents an unrelated open control from contradicting the expected clean dispatch. These corrections preserve the intended outcomes.

The installed command's `src/test-files.ts` path rule matches this existing test file. Both commits that change it have its required trailer. Product commit `d06041bdf0` changes no test file.

## Verification

The report's whole-file criterion command runs all cases from the planned filtered commands without changing runner semantics or skipping cases. Its latest green run follows the test-correction commit and the discarded condition edits. The sole material criterion gap is F1.

- Red-first criterion evidence read back: `check c-tests: 1 implementation/check-c-tests-1793265558580-3098514.log`, 8 pass / 4 fail before the product implementation. Failures show closed-phase build/manifest acceptance voiding, pending history blocking, and completed-walk acceptance voiding.
- Final criterion evidence read back: `check c-tests: 0 implementation/check-c-tests-1793265918970-3159099.log`, 12 pass / 0 fail, 49 assertions on the reviewed implementation.
- Fixture correction evidence read back: `check c-tests: 1 implementation/check-c-tests-1793265702405-3109226.log`, showing the hidden seeded finding that the cache invalidation corrects.
- Deliberate-break evidence read back: `check cond-c3: 1 implementation/check-cond-c3-1793265869085-3142655.log`, `check cond-c4: 1 implementation/check-cond-c4-1793265881365-3146439.log`, and `check cond-c6: 1 implementation/check-cond-c6-1793265891713-3146739.log`. These discriminate non-walk membership, ordinary cohort membership and unresolved context. They do not cover the missing completed-member condition.
- Configured checks: `check cheap: 0 implementation/check-cheap-1793265941698-3159589.log`. The kept log includes clean hooks typechecking. `akrogon verify --known-red` returned exit 0, reusing receipt `2b45caab-a07c-49c6-893e-a110f2f02e88` for tree `3c2b4c2efbed123efba8f74e84ce070c2303811c`. There is no configured red command to excuse.
- Review dependency setup: `check review-b-setup: 0 implementation/check-review-b-setup-1793266096464-3339841.log`, using the configured locked setup before dependency-using review proofs.

## Neighbor-suite base red and lifecycle filing

Exact command, run from each corresponding repository root:

```sh
bun test ./.claude/hooks/tests/residue-triage.test.ts ./.claude/hooks/tests/residue-disposition-branches.test.ts ./.claude/hooks/tests/residue-verdicts.test.ts ./.claude/workflow/scripts/check-residue-acceptance.test.ts ./.claude/workflow/scripts/check-residue-triage-proof.test.ts ./.claude/hooks/tests/phase-advance-decisions.test.ts
```

The original implementation run (`check residue-suites: 1 implementation/check-residue-suites-1793265834286-3132765.log`) completed 163 tests with five failures. Its one same-scope retry on the reviewed head also completed 163 tests with the same failures: `check review-b-neighbor-retry: 1 implementation/check-review-b-neighbor-retry-1793266115269-3346892.log`.

A temporary detached worktree at the compared base ran the configured locked setup and the identical test command: `check review-b-neighbor-base: 1 implementation/check-review-b-neighbor-base-1793266131956-3352731.log`. Both head and base logs were read back. Each completes with 158 pass / 5 fail. Four failures in `residue-verdicts.test.ts` follow missing fixture-log reads, and `decide refuses a close when no current phase is recorded` receives `no active blueprint phase sequence (unreadable-blueprint)`. The tested neighbor files are unchanged by this leaf, and the same failures at the base establish that these are not introduced by this diff. This optional combined command does not replace the required criterion or configured checks. The detached worktree was removed and its directory's absence checked.

Lifecycle filing used the seed-issue skill. Root `akrogon.yaml` routes to `Tamdoma/tamdoma-framework`, matching origin. The recent-author lookup (all states, since 2026-10-27, limit 60) and `residue verdicts` keyword lookup (all states, limit 15) each failed twice with HTTP 401 Requires authentication. The current gh process credential was used. No account identity could be established from the rejected requests and no credential values were read.

The attempted command was `gh issue create -R Tamdoma/tamdoma-framework --title 'Combined residue and phase-advance test run fails five cases on compared base' --body-file -`, with the six-section intake supplied through literal stdin. Result: `check review-b-base-filing: 1 implementation/check-review-b-base-filing-1793266249790-3426791.log`, `HTTP 401: Requires authentication (https://api.github.com/graphql)`. No issue creation is claimed. This filing failure does not gate a brief criterion.

Last operation: lifecycle base-red intake failed with HTTP 401; search failed with HTTP 401 after one retry of each lookup.
Next: none intake stopped because the current gh credential is unauthorized; the leaf review continues with F1.

## Operator actions

None required for the leaf's done-criteria. No live actions or credentials are needed for F1.

## 2026-10-29 — check.repair

Read both initial reviews, the current brief, design, plan and implementation report. A reports only nonblocking N1 (unused test import). B's F1 is the sole Fix. The head remains `d06041bdf0ae34c26c804bf8634a1a92c43c3a83` and the worktree is clean. No product repair is required, and no code, test, plan or design changes or commits were made in this pass. Existing verification remains applicable to the unchanged inputs; no checks were repeated for this handoff.

Evidence read back: `check repair-b-handoff-scope: 0 implementation/check-repair-b-handoff-scope-1793266396472-3435005.log`, recording A's findings, the existing criterion-4 setup, the unchanged head and clean diff.

### Handed to A

- **F1 / criterion 4:** missing proof case under the check.repair exception for a case the existing runner/helpers can run. Extend `.claude/hooks/tests/phase-aware-residue.test.ts` using `checkerProblemBoundBuild`, `seedCompletedRecord`, `runDecide`, `readHookState` and `gateBlocks`: accept the member's build-bound problem, close that member through the real cohort-waiting path, confirm its completion while the slot remains current, rebuild, then prove unrelated dispatch blocks and its own skill/phase rerun admits. Run `akrogon run-check --name c-tests -- bun test ./.claude/hooks/tests/phase-aware-residue.test.ts` after the final edit and record a deliberate completed-member-rule violation turning the case red. Existing proof machinery suffices and no live action is needed.

No operator actions are open for the leaf. The previously recorded base-red filing error does not gate this handoff. Requested destination: `check.fix`, slot A.

## 2026-10-29 — check.review re-check after check.fix

Prior reviewed base: `dbeb9a1de9af1debb099c1b2defd47e2971e4d54`
Prior reviewed head: `d06041bdf0ae34c26c804bf8634a1a92c43c3a83`
Handed-off base: `06df22700d14236fc32b7358a25e769824d7944e`
Reviewed head: `40e852285e9d069bf4c86dd6891db4b4d704a3c9`
Verdict: **ready**

### Repair scope and refresh

Computed `git range-diff dbeb9a1de9af1debb099c1b2defd47e2971e4d54..d06041bdf0ae34c26c804bf8634a1a92c43c3a83 06df22700d14236fc32b7358a25e769824d7944e..40e852285e9d069bf4c86dd6891db4b4d704a3c9` independently. The two existing test commits are unchanged. The product commit has only a context change from the refreshed base's `contract-input` exemption. Compared that live base function with the rebased function: both upstream hard-break exemptions remain, and this leaf still adds only the history short-circuit before that arm. The added repair commit is `40e852285e9d069bf4c86dd6891db4b4d704a3c9`, containing one 24-line test addition. No main-branch commits were reviewed as leaf repairs.

Evidence read back: `check recheck-b-range: 0 implementation/check-recheck-b-range-1793266567027-3471600.log` and `check recheck-b-repair-evidence: 0 implementation/check-recheck-b-repair-evidence-1793266593314-3490277.log`. The worktree was clean at the reviewed head. No code was changed or committed during this re-check.

### F1 resolved

The new case accepts c2's build-bound problem, supplies its completed dispatch and closes c2 through real `runDecide`. It asserts `cohort-waiting`, c2's presence in `cohort_tracker.completed`, and the c1 snapshot remaining current. After rebuilding, the acceptance is void, unrelated dispatch blocks on g1, and its own skill/phase rerun admits. This exercises the previously missing criterion-4 outcome without mocking the reader or introducing proof machinery.

Read back `check f1-red: 1 implementation/check-f1-red-1793266504773-3456094.log`: the deliberate tracker-based history violation reaches the new case's post-completion assertion and returns `accepted` instead of `void`. The violation is absent from the repaired diff.

Read back `check c-tests: 0 implementation/check-c-tests-1793266510181-3456975.log`: the full planned criterion file runs 13 tests, 0 fail, 55 assertions, including the new completed-member case. No previous tests or expectations were changed, filtered or disabled. The current test addition matches the case exercised by this final green evidence. No proof-command correction was needed.

### Test-Change trailers and checks

Repair commit trailer: `Test-Change: .claude/hooks/tests/phase-aware-residue.test.ts adds the completed-cohort-member case for brief criterion 4 handed over by review-B F1; no existing expectation changed`. Accepted: the cited criterion and F1 require this added case, and the path matches the installed `src/test-files.ts` rule. The two rebased earlier test trailers remain equivalent to those accepted in the initial review.

Configured checks are green: `check cheap: 0 implementation/check-cheap-1793266532575-3457588.log`, read back. `akrogon verify` in this re-check exits 0 and reuses receipt `4646d00b-0722-4864-bc99-c2d0f1265bc2` for the current tree `cdc7293b0d0ec06ee4cd1352cdf8c8c061f1bc96`. No suite was unnecessarily repeated.

The repair changes no documented behavior, AREA files, lessons or live actions. No new findings were introduced. B holds no reusable Nits to record. A's previously nonblocking unused-import Nit remains outside this proof repair. No operator action gates the leaf. F1 is closed and no Fix remains.
