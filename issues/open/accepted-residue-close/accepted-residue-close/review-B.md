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
