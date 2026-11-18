# Review B: accepted-residue-close

Date: 2026-11-18
Phase: check.review, initial blind review
Base: `08e322db25ae3b550cff210c1a5c8c44cb3637c3`
Reviewed head: `fe8ff5b40d4a0d1c60d54b46ad203859523bf25e`
Verdict: **fix**

## Findings

### B-F1: A replacement attempt inherits an earlier attempt's acceptance

Fix. `.claude/hooks/posttool/skill-completion.ts:339-348` identifies the attempt only by its dispatch window. The real retry path allows reuse of a PARTIAL log (`pretool-skill.ts:388-440`). When a new attempt in that window produces the same log bytes, `recordLeftoverProblems` recreates the same problem ID and handoff bindings, and `applyTriageProblems` overwrites its dispatch attribution while preserving the existing acceptance. Neither the ID nor these bindings includes the dispatch's session/opened_at identity. Consequently `residueDisposition` reports the earlier acceptance current for the replacement attempt.

Concrete criterion-2 scenario: complete attempt `opened_at=2000` with PARTIAL residue, accept its leftover, replace the dispatch with `opened_at=3000` without changing the log or handoff inputs, complete it, and execute the replacement's recheck. The replacement completion reports GATE_UNRUN instead of LOG_RESIDUE. Recheck exits 0, promotes the shared output, and advances `promote -> finish` without any acceptance for attempt 3000. This violates brief criterion 2's explicit other-attempt exclusion and D1's attempt scope. The existing tests omit that scenario.

Evidence: `implementation/review-B-attempt-proof.test.ts` copies the existing boundary fixture and appends this case. Command: `akrogon run-check --name review-b-attempt -- bun test --isolate <leaf>/implementation/review-B-attempt-proof.test.ts --test-name-pattern B-F1`.

`check review-b-attempt: 1 implementation/check-review-b-attempt-1794995492442-339181.log`

Read back with `akrogon log`. The expected blocking exit was 1, actual 0. The log records `[step-commit] ...:3000 nothing changed, skipping` and `Phase promote completed, advanced to finish`. This is a leaf-caused red and needs no unrelated-base retry.

Repair the shared attempt/acceptance association, including the recheck command's selection of a live record, so an earlier acceptance cannot be reassigned to a replacement session/admission. Preserve the valid same-attempt recheck. Add this boundary regression and show red-before/green-after.

### B-F2: Criterion 1 has no proof that the accepted close commits a step

Fix. `.claude/hooks/tests/promotion-recheck.test.ts:927-962` asserts promotion, progression, unchanged log bytes, and unchanged index/status. Its outputs all live under ignored `.spec/`, with no commit-eligible output. A no-op step commit therefore satisfies every assertion. The report calls this proof of a step commit, but it only exercises `nothing changed, skipping`.

Criterion 1 explicitly requires an ordinary phase with shared outputs and step commits to commit the step. No accepted-residue test observes a new git commit or its output contents. Existing general step-commit tests cannot catch omission of the commit from this new accepted-residue close path.

Concrete proof of the gap: `implementation/review-B-commit-disabled-proof.test.ts` copies the existing test unchanged except for setting fixture `git_automation.enabled: false` before the success case. The entire success case still passes all 18 assertions.

`check review-b-commit-disabled: 0 implementation/check-review-b-commit-disabled-1794995526000-356842.log`

Command: `akrogon run-check --name review-b-commit-disabled -- bun test --isolate <leaf>/implementation/review-B-commit-disabled-proof.test.ts --test-name-pattern 'the printed recheck command closes an accepted residue'`. Read back with `akrogon log`.

The existing fixture/runner can express this missing case. Add a real commit-eligible output to the accepted-residue close scenario and assert the resulting commit and committed bytes. Show that disabling/removing the step commit makes the proof red. This is a missing case/capture for the existing runner, to be handed to A under check.repair's split.

### B-F3: The new documentation tests judge authored prose by exact phrases

Fix. `.claude/workflow/scripts/residue-close-docs.test.ts:39-40` requires the English phrases `route-bound verification gates` and `shared promotion` in each authored surface. These are explanations, not commands, numbers, or fixed references that execute literally. The actual source is the documentation generated for this leaf and subsequently checked by `bun test` during the planned C4 proof. The test substitutes phrase presence for the reviewing agent's judgment that the documentation accurately explains the close. It also accepts the opposite meaning if the same phrases remain.

This meets check-issue's explicit model-written-text rule without needing a failing production run and conflicts with its rule rejecting tests of prose wording. The literal command/path references can be checked as references. Remove the authored-English phrase gate, record the corrected C4 proof reading in the plan, and judge the statements against the code and boundary evidence. The three statements currently agree with the intended behavior, subject to B-F1's attempt-scoping bug. This is not a request to rewrite correct documentation.

## Verification and scope

- Read brief, design, full plan, implementation report, lifecycle/ponytail/lesson references, affected area/index entries, the residue and invocation runbooks, advance header, verification runbook, and log-facts contract. Traced recheck selection, gate execution/consumption, triage IDs/freshness/bindings, completion, promotion, progression, and step commits. No changed AREA.md or lesson removal exists in the diff.
- The initial diff is the five commits above the recorded base. Worktree stayed clean and head unchanged. No code or committed test was edited, no commit was made, and the peer's current review was not read.
- Read back `check final-crit1-3: 0 implementation/check-final-crit1-3-1794995304731-237809.log` (36 pass), `check final-crit2-4: 0 implementation/check-final-crit2-4-1794995299407-237808.log` (17 pass), `check final-typecheck: 0 implementation/check-final-typecheck-1794995310676-242044.log`, and `check impl-baseline-residue: 0 implementation/check-impl-baseline-residue-1794995278352-227729.log` (47 pass). The final changed-test proofs postdate the final test correction. Bundling the two CLI/doc files preserves their planned cases and runner semantics. No planned test or runner configuration was filtered or disabled in the implementation.
- Read the natural red `check final-red-promotion-recheck: 1 implementation/check-final-red-promotion-recheck-1794994438068-3901623.log` and plan's deliberate-break logs for the unaccepted/stale and failing-gate cases. These establish the exercised guards, but do not cover B-F1 or B-F2.
- Read the recorded cheap output through `akrogon log` and the verify receipt for the exact reviewed head. Required checks were recorded green. Did not rerun the full suite because current evidence exists. The two narrow review proofs address specific missing scenarios only.
- No grants or external paid/live operations apply. At audit time all 38 `implementation/check-*.log` files had matching check_end rows in `issues/timings.jsonl`. The review's local test fixtures clean up through the existing afterEach harness. Proof sources are kept beside their logs for repair review. No abandoned review capture remains and both proof terminals were removed.

## Test-Change trailers

Path classification checked against akrogon's `src/test-files.ts`.

1. `a4ab09d9418cab9d5392f1aa9ad810c9fc80270b`: `Test-Change: .claude/hooks/tests/promotion-recheck.test.ts leaf accepted-residue-close plan D4; residue close cases appended, no existing expectation changed`. Valid citation to the leaf's criterion outcomes. The fixtureEnv extraction preserves existing behavior and expectations.
2. Same commit: `Test-Change: .claude/workflow/scripts/check-residue-acceptance.test.ts leaf accepted-residue-close plan D4; recheck_command cases appended, no existing expectation changed`. Valid citation for the appended JSON/selector cases.
3. `fe8ff5b40d4a0d1c60d54b46ad203859523bf25e`: `Test-Change: .claude/workflow/scripts/residue-close-docs.test.ts corrected expectation: the header block follows the shebang; real source is advance-phase.ts line 1`. Citation matches the actual shebang and justifies that expectation correction. It does not justify the prose gate in B-F3.

No existing assertion or fixture was deleted. No uncited change to an existing expectation was found.

## Operator actions

None.

## Nits

None retained. The three findings above block the verdict under the named criterion or explicit review rule.

## 2026-11-18 check.repair

Repair starts at `fe8ff5b40d4a0d1c60d54b46ad203859523bf25e`. Read both initial reviews. A-F1 (unit findings) and B-F1 (attempt association) are product defects repaired separately with one reproduction case and test/fix commits apiece. No operator actions or live/paid operations apply.

### Handed to A

- B-F2: criterion 1 lacks the commit-producing case in the existing `promotion-recheck.test.ts` fixture and `bun test --isolate` runner. This is the skill's missing-case exception. Add a commit-eligible output, observe the commit and bytes, and show the proof red when commits are disabled.
- B-F3: correcting/removing the authored-prose assertions in `residue-close-docs.test.ts` changes existing test expectations and the planned C4 proof reading. Both belong to A under the test-expectation/proof-command exceptions.

### A-F1 repaired

- Reproduction commit `c6789f6d6`: a PARTIAL log with accepted coverage residue and an unaccepted unit finding reached `finish`. `check repair-af1-red: 1 implementation/check-repair-af1-red-1794995817923-431362.log` (36 pass, 1 fail). Read back with `akrogon log`.
- Repair returns the exact problems `recordLeftoverProblems` saved and checks all of them, instead of scanning only coverage names in persisted state. This includes unit findings and excludes stale problems from other log revisions. A failed recorder cannot authorize an excuse.
- `check repair-af1-green: 0 implementation/check-repair-af1-green-1794995855699-439062.log` (37 pass). Same planned command: `bun test --isolate ./.claude/hooks/tests/promotion-recheck.test.ts`, including A's original proofs, read back with `akrogon log`.
- Searched every `recordLeftoverProblems` caller: the production caller is shared completion; two residue-gate-runner tests use the exported writer. Gate findings already require all produced findings accepted-current. No sibling production excuse remains that iterates only coverage names.

A-F1 fix commit: `380072da7180d070c7b6160a2d97e247d864d716`. Its reproduction commit is `c6789f6d60b8353938772299f2cae4c79e8ac747`.

### B-F1 repaired

- Reproduction commit `6b3c34a55c9691c5914821306b189c6d9640ab33` adds one boundary case covering an old report accepted after the window was replaced, refusal of the old command, refusal of inherited acceptance, refusal of that report after the new attempt records its bindings, and success after fresh acceptance.
- `check repair-bf1-red: 1 implementation/check-repair-bf1-red-1794995921715-461353.log` (37 pass, 1 fail) on product head `380072da7180d070c7b6160a2d97e247d864d716`: the command for the old acceptance changed from opened_at 2000 to 3000. Read back with `akrogon log`. The original review's inheritance reproduction supplies the separate failing-close trace. These reds are caused by B-F1, not a base failure.
- Fix commit `5da1b4c97f056bfd19dcfb6d5463ca9b280d7e45` adds the existing GateAttempt identity triple to leftover bindings. The existing acceptance `bindings_sha` check now voids acceptance when another admission overwrites the same log/problem. Recheck command selection uses the recorded identity, and acceptance refuses a pinned report whose live bindings changed. No new ID format, acceptance format, retry path, or runner was added. The one type addition in `hook-state-core.ts` expresses the dispatch binding that brief criterion 2 requires.
- `check repair-bf1-green: 0 implementation/check-repair-bf1-green-1794995983432-569797.log` (38 pass). Same planned `bun test --isolate ./.claude/hooks/tests/promotion-recheck.test.ts` command includes A's original C1-C3 proofs and both repair reproductions. Read back with `akrogon log`.
- Binding construction preserves the current log's raw evidence_revision and handoff/artifact/evaluator bindings. All production log-leftover writes come from shared completion, which supplies the live or retained GateAttempt. The two direct writer tests intentionally have no dispatch attempt. Checker problems retain their existing gate-attempt behavior.

### Final repair validation

Final base remains `08e322db25ae3b550cff210c1a5c8c44cb3637c3`; handed-off head is `5da1b4c97f056bfd19dcfb6d5463ca9b280d7e45`. No rebase or branch refresh occurred. Four repair commits, each belonging to exactly one behavior Fix. Both reproduction commits have a Test-Change trailer naming the real source and criterion. No existing expectation was corrected by B.

- `check repair-cli-docs: 0 implementation/check-repair-cli-docs-1794996013848-600087.log`: the two planned workflow test files, 17 pass. The existing prose checks passing does not resolve B-F3.
- `check repair-baseline: 0 implementation/check-repair-baseline-1794996015336-600076.log`: planned residue-triage/phase-aware-residue/residue-verdicts baseline plus residue-gate-runner (the other caller of the changed leftover writer), 68 pass. No planned case was removed or filtered.
- `check repair-typecheck: 0 implementation/check-repair-typecheck-1794996019025-600063.log`: `bun run hooks:typecheck`.

All cited final logs were read back with `akrogon log`. Dependency setup ran under the printed install lock before the first repair proof. The tests ran after the latest changes to their inputs. `git diff --check` passed, the final worktree is clean, and test fixtures and all seven repair proof terminals were cleaned by their owners. No covered launch, abandoned capture, known-red disposition, or operator action remains. No full verify or merge_checks ran because the destination is check.fix.

### Remaining handoff

B-F2 and B-F3 under Handed to A remain open. A-F1 and B-F1 are repaired with red/green evidence. A must finish the commit-producing C1 case and the C4 test/proof correction, update its implementation report, and return the repair diff to B for re-check. No repository runbook or design file was changed by B.

## 2026-11-18 check.review re-check after check.fix

Prior reviewed base: `08e322db25ae3b550cff210c1a5c8c44cb3637c3`. Prior reviewed head: `fe8ff5b40d4a0d1c60d54b46ad203859523bf25e`. Previous B repair handoff: `5da1b4c97f056bfd19dcfb6d5463ca9b280d7e45`. Current base: `d5f0d61912e57cb0bae0419b0f3802f0bcc23345`. Reviewed head: `1fe40e46b51c41bcb606d337703c6f9d0ac875dc`.

Verdict: **ready**. No new Fix, retained Nit, or operator action. All prior findings are resolved.

### Rebase and review scope

Computed the required range-diff independently, from the report's recorded old and handed-off base/head:

`git range-diff 08e322db25ae3b550cff210c1a5c8c44cb3637c3..fe8ff5b40d4a0d1c60d54b46ad203859523bf25e d5f0d61912e57cb0bae0419b0f3802f0bcc23345..1fe40e46b51c41bcb606d337703c6f9d0ac875dc`

`check recheck-range: 0 implementation/check-recheck-range-1794996404990-830501.log`

All five original commits are patch-identical after rebase. The four B repair commits and A's final test/proof correction are the added commits. Also compared B's repair series before/after rebase: `git range-diff fe8ff5b40d4a0d1c60d54b46ad203859523bf25e..5da1b4c97f056bfd19dcfb6d5463ca9b280d7e45 4d24fbed5a40b805bf03af0e9904d235ce6ab5df..a35244bf58e98d281b7dbd91f02e2151e6684611` shows all four patch-identical.

`check recheck-rebased-b-repairs: 0 implementation/check-recheck-rebased-b-repairs-1794996434510-832810.log`

Both kept range-diff logs were read back with `akrogon log`. Reviewed the repair commits and their affected contracts, excluding main's unrelated Astro changes from repair review. No conflict-resolution changes, changed AREA.md, lesson removal, or runner-configuration change exists in the repair series.

### Earlier findings

- **A-F1 resolved:** shared completion checks every problem returned by the current log's recorder, including unit findings. The original A-F1 reproduction still passes in the final 39-case run.
- **B-F1 resolved:** the exact dispatch triple is included in leftover bindings and therefore in the acceptance's existing bindings hash. The command uses that stored triple, and stale pinned bindings cannot be accepted for a replacement attempt. The final B-F1 boundary case still proves old-command refusal, blocked inheritance, stale-report refusal, and successful fresh acceptance. These product repairs are unchanged by A's rebase.
- **B-F2 resolved:** A's new boundary case supplies a declared tracked `site/output/pack.json` and the admission baseline. It observes a changed HEAD and the committed output bytes, then the advanced phase. The existing success case still observes promotion, gate consumption, and unchanged PARTIAL bytes. Read `check bf2-commit-disabled-red: 1 implementation/check-bf2-commit-disabled-red-1794996270884-771036.log`: disabling fixture git automation makes the new case fail at the changed-HEAD assertion. Read `check bf2-full-file: 0 implementation/check-bf2-full-file-1794996282266-772573.log`: after reverting the deliberate break, all 39 cases pass. The final current-head run below repeats that proof after the latest test edit.
- **B-F3 resolved:** A removed only the authored-English phrase assertions. The same three documentation surfaces and six cases remain, checking the literal command references. `plan.md` records that the semantics are read by the reviewer, and the report records the old/new observations and reason. This is the requested model-choice/prose correction, not a weakened mechanical proof. Read the actual advance header, residue-triage and invoke-contract statements: all name recheck as the accepted-residue close, and all correctly state that bare `--from` executes no route-bound verification gates or promotion. Traced bare advance's checked state transition, recheck's pre-lock gate execution, completion's promotion call and step-commit call. No further documented behavior changed during repair.

### Current verification evidence

Read each cited log with `akrogon log`:

- `check fix-crit1-3: 0 implementation/check-fix-crit1-3-1794996327807-793637.log`: 39 pass, including the new commit case and both B repair reproductions.
- `check fix-crit2-4: 0 implementation/check-fix-crit2-4-1794996322024-793639.log`: 17 pass, including all six literal-reference doc cases.
- `check fix-baseline: 0 implementation/check-fix-baseline-1794996331262-797545.log`: 47 pass.
- `check fix-typecheck: 0 implementation/check-fix-typecheck-1794996334356-797547.log`: hooks typecheck passes.
- `check cheap: 0 implementation/check-cheap-1794996359131-803732.log`: required cheap checks pass. Verify receipt `3328a499-14fe-4c62-992a-64bf32ae3923` names the exact reviewed head and current base, has pending=false and exit status 0, and records `verify leaf 1fe40e46b51c41bcb606d337703c6f9d0ac875dc: green`.

The final test runs postdate the latest test/helper changes and the deliberate-break revert. Planned test commands and scope were preserved. Current verification exists, so no test rerun was needed during this re-check. No known-red judgment or red-merge recovery is involved.

### Test-Change trailer audit after rebase

The path rule in akrogon's `src/test-files.ts` matches both repaired test paths. Current `<base>..HEAD` trailers are:

1. `28d057ed00`, promotion-recheck.test.ts: leaf plan D4, appended residue-close cases. Original accepted citation, unchanged by rebase.
2. `28d057ed00`, check-residue-acceptance.test.ts: leaf plan D4, appended recheck_command cases. Original accepted citation, unchanged by rebase.
3. `4d24fbed5a`, residue-close-docs.test.ts: the real advance-phase shebang justifies the header-regex correction. Unchanged by rebase.
4. `4076c21816`, promotion-recheck.test.ts: A-F1's real PARTIAL unit-route log beside accepted coverage residue, criterion 2. Reproduction-only addition, valid source.
5. `8791b55170`, promotion-recheck.test.ts: B-F1's real retry sharing a PARTIAL log/window, criterion 2. Reproduction-only addition, valid source.
6. `1fe40e46b5`, promotion-recheck.test.ts: brief criterion 1's step commit and B-F2 justify the new commit-producing case. No existing expectation changed.
7. `1fe40e46b5`, residue-close-docs.test.ts: B-F3 and the explicit prose-wording rule justify deleting the two phrase expectations. Literal command references remain. Valid correction of the rejected expectation, not deletion of a functional regression guard.

### Pass completion

At audit time all 57 check logs matched check_end rows in issues/timings.jsonl. No paid/live grant or launch applies. The re-check launched only two read-only git range comparisons, each with a completed kept result. No abandoned capture, fixture, or terminal was created. The worktree stayed clean and HEAD unchanged. No reusable Nit remains to record as a lesson.

All prior Fixes are closed. Requested destination: merge, verdict ready.

## 2026-11-18 merge: solo attempt e7cc0655-8a94-4a4d-a2c8-672eb16ccbd4

Read current brief, design, plan, implementation report, both reviews and merge lifecycle rules. Initial worktree was clean. Prior reviewed base: `d5f0d61912e57cb0bae0419b0f3802f0bcc23345`. Prior reviewed head: `1fe40e46b51c41bcb606d337703c6f9d0ac875dc`. Fetched origin/main target: `72abc1ff8d5b30cdae4d7e102cf7adc85553251a`.

Rebase conflicted only at the end of `promotion-recheck.test.ts`, where upstream shared-pack-recovery and this leaf both appended cases. Kept both complete groups, with every original assertion and fixture unchanged. Continued the ten-commit rebase successfully. Resolved head: `0d440eb7211607fcbeee58e5e7b261b02bc5a282`.

- `check merge-rebase: 1 implementation/check-merge-rebase-1795006128660-1550344.log`: the expected append/append conflict, not a test failure.
- `check merge-rebase-continue: 0 implementation/check-merge-rebase-continue-1795006154088-1560825.log`.
- `check merge-range: 0 implementation/check-merge-range-1795006170412-1562385.log`: `git range-diff d5f0d61912e57cb0bae0419b0f3802f0bcc23345..1fe40e46b51c41bcb606d337703c6f9d0ac875dc origin/main..HEAD`. Only the first test commit's append context differs. All nine later patches, including both product repairs and A's final proofs, are identical. Direct comparison of the conflicted file with the prior reviewed head shows only upstream's archive helper and five archive cases added before this leaf's cases.
- `check merge-retired-lessons: 0 implementation/check-merge-retired-lessons-1795006170606-1562468.log`: the installed removeRetiredLessons helper printed `none`. No removal or fixup commit was needed.

Cited conflict-resolution logs were read back with akrogon log. No test expectation correction or product change was made during merge. No grants, paid calls or live proof apply. Next: verify the rebased head under this attempt, then the checked landing gates.

### Mechanical merge repair: register the planned documentation test

The first full merge run (`99042ddd-43b4-427c-a7a0-41891b94d412`) tested `0d440eb7211607fcbeee58e5e7b261b02bc5a282` on `72abc1ff8d5b30cdae4d7e102cf7adc85553251a`. Its configured command is `bun run framework:verify`. The hooks:selftest coverage gate reports this leaf's new `.claude/workflow/scripts/residue-close-docs.test.ts` under `unwired`; missingCheap, orphaned and missingNames are empty. The test is in the leaf's planned C4 proof but was absent from package.json's standard verification graph. This red has a direct cause in the leaf, so no unrelated-base retry or known-red exception applies.

Commit `2f1ce72a0` adds a test:residue-close-docs script invoking the existing planned bun test command and adds that script to the existing framework:verify:rest-d lane. This is mechanical runner registration, not a change to the planned proof command, test cases, assertions, design, or live scope. Package.json is not a test path under the trailer rule.

`check merge-wiring-proof: 0 implementation/check-merge-wiring-proof-1795006496212-1802133.log`: the existing verify-aliases coverage gate passes (1 case) and the registered documentation command runs all 6 existing cases green. Read the kept output with akrogon log. The first full run continues to its own final result before a full rerun on the repaired committed head.

First full merge verification ended by its own verdict: `verify verify: 1 implementation/check-verify-1795006899687-1565386.log`, `verify merge 0d440eb7211607fcbeee58e5e7b261b02bc5a282: red`. The kept log was read with akrogon log. Exact failed configured command: `bun run framework:verify`; failing unit: hooks:selftest, verify-aliases > framework:verify closure preserves fast steps, base verify files and base verify names. Failure data: missingCheap=[], missingNames=[], orphaned=[], unwired=[.claude/workflow/scripts/residue-close-docs.test.ts]. The hooks summary is 5489 pass, 7 skip, 1 fail, and the full core run reached its normal exit. Approximate wall time: 12 minutes.

The scoped wiring repair is `2f1ce72a0d4d544b6ef000ca03840a94aa4585e4`. A full `akrogon verify --attempt e7cc0655-8a94-4a4d-a2c8-672eb16ccbd4` rerun has started on that committed head. No check or proof was skipped or filtered in either full run.

### Final merge verification and landing gate

`verify verify: 0 implementation/check-verify-1795007570449-1917943.log` and `verify merge 2f1ce72a0d4d544b6ef000ca03840a94aa4585e4: green`. Read the completed kept log with akrogon log. Receipt `95d9a4ad-a327-4c78-beb5-1f6aa8b67768` names the committed repaired head, merge scope and this attempt. The rerun ended normally. The hook suite reports 5490 pass, 7 existing skips, 0 fail; the registered documentation test reports 6 pass, 0 fail. No configured check command was omitted or filtered. Approximate full rerun wall time: 11 minutes.

`akrogon phase accepted-residue-close merged --slot B --check --attempt e7cc0655-8a94-4a4d-a2c8-672eb16ccbd4` returned `ok`. The worktree is clean, and the tested head is `2f1ce72a0d4d544b6ef000ca03840a94aa4585e4`. Both verification terminals were removed after their final results. No operator blocker or advisory failure remains. Read the standalone issue owner's brief for completion and the required post-landing broadcast.
