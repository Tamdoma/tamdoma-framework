# Review B

Date: 2026-10-16
Phase: check.review
Base: 4eb9edec683936980a17d0847b046959c891e41b
Reviewed head: 29eed185638b0bea7a68effab3835100328048f4
Verdict: ready

## Findings

No Fixes or Nits. Reviewed the whole diff against the brief, design and plan. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read.

Directory creation now follows enforcement and window opening, before allow. The mkdir error includes the declared path and OS error. The failure path releases the claimed slot and removes both the newly opened window and unfinished dispatch record. Opening authority does not require existing directories: baseline capture handles absent paths, and the strict mutation persists only after its callback succeeds. An opening refusal leaves windowKey unset, preserving the existing attempt. Existing directories are never removed. The outside-repository guard is retained.

The changed orchestrator runtime documentation matches the new order. Followed docs/reference-index.md to .claude/hooks/AREA.md and the relevant state/window implementations. No AREA.md changed. No lessons were removed or added.

## Verification evidence

Read the following saved logs through akrogon log using their absolute leaf paths. Existing current evidence was sufficient, so no test rerun was needed.

- `check criteria: 0 implementation/check-criteria-1792159244809-1666076.log`: 44 pass, 0 fail. Covers all five criteria through real hook subprocesses, including admission refusal, effort refusal, existing log-collision cases, admitted directories, ENOTDIR refusal with empty slot/window/dispatch state, same-session retry, preserved existing content and outside-repository refusal.
- `check window-slot: 0 implementation/check-window-slot-1792159241885-1664766.log`: 44 pass, 0 fail, including strict persistence, window lifecycle and slot arbitration regression cases.
- `check cheap: 0 implementation/check-cheap-1792159273612-1667566.log`: the implementation report records akrogon verify green on the reviewed head. Read the retained configured-check output. No planned command, test or runner configuration was skipped or disabled in this diff.
- `check red-base: 1 implementation/check-red-base-1792158842007-1616653.log`: pre-fix enforcement refusal created the deliverable directory, mkdir failure incorrectly allowed dispatch, and an outside-path refusal created the in-repository log parent.
- `check red-break-abandon: 1 implementation/check-red-break-abandon-1792159226685-1663392.log`: removing abandonment leaves the failed attempt's declared-output window and turns criterion 3 red.

The passing criteria run includes the corrected retry and follows the latest test changes. The regression and configured-check runs follow the product changes. The intentional red runs are development proof, superseded by the current green runs.

## Test-Change trailers

The path rule in /home/ivan/Work/infra/akrogon/src/test-files.ts matches .claude/hooks/tests/pretool-skill.test.ts. Both commits touching that existing test file carry a trailer:

- 98a5195ba: `Test-Change: .claude/hooks/tests/pretool-skill.test.ts added describe "declared output directories after admission" (5 cases); no existing expectation changed`. Accepted: new cases implement the brief's five outcomes, and the commit changes no existing expectations.
- 84fab8097: `Test-Change: .claude/hooks/tests/pretool-skill.test.ts retry in "a directory that cannot be created refuses the dispatch and releases its slot claim and window" reuses session sess-out-mkdir-fail; real output: "[tamdoma][BLOCK][session-lease] Session sess-out-mkdir-fail holds the orchestration lease" (implementation/check-criteria-1792159200955-1656715.log)`. Accepted: read the cited failure, which shows the unrelated session lease refusing the different-session retry. The design preserves that lease. The correction keeps every assertion and retries with a new tool use ID in the original session.

## Operator actions

None.

## 2026-10-16 check.repair

Input head: 29eed185638b0bea7a68effab3835100328048f4.
Repaired F1 from review-A.md in commit a94903351: invoke-contract.md now describes opening the window before creating the output directories, matching the code and orchestrator.md. This is a documentation correction with no locked decision, live action or test expectation change. No item is handed to A, and no operator action is open.

Before evidence: `check repair-b-before: 0 implementation/check-repair-b-before-1792159394630-1685767.log` shows invoke-contract.md:127 describing creation before opening. After evidence: `check repair-b-doc: 0 implementation/check-repair-b-doc-1792159403123-1686396.log` records the one-line correction, clean diff check and commit. Both logs were read back through akrogon log.

All five criterion proofs and the window/slot regression remain current: this repair changes only the contract prose, with no change to their tests, commands, exercised code, helpers, fixtures, configuration or lockfiles. Kept the earlier green evidence. No reproduction test is appropriate for this prose correction. A's N1 remains deferred with its stated missing realistic source. B holds no reusable Nit to record.

Final verification: `akrogon verify` exited 0 on committed head a94903351a06816491a1b3d5f45ebcf0a0fc059a, printing `verify leaf a94903351a06816491a1b3d5f45ebcf0a0fc059a: green` and `verify cheap: 0 implementation/check-cheap-1792159429817-1686590.log`. Read the retained check log through akrogon log. No merge checks were run. Repair complete, with no remaining Fixes.

## 2026-10-16 merge attempt 3f7a4e55-6c29-4144-b9dc-d0e93b467e51

Applied memberless top and tested head: a94903351a06816491a1b3d5f45ebcf0a0fc059a.
Rebase target / built_on base: 4eb9edec683936980a17d0847b046959c891e41b. No fetch, rebase or code change was made by B in this applied-top pass.

`akrogon verify --attempt 3f7a4e55-6c29-4144-b9dc-d0e93b467e51` exited 1, printing `verify merge a94903351a06816491a1b3d5f45ebcf0a0fc059a: red` and `verify verify: 1 implementation/check-verify-1792159527722-1699374.log`. Read the retained log through akrogon log.

Failing configured command, exactly as configured:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

F2. The full hook suite still asserts the retired directory-creation behavior in `.claude/hooks/tests/validate-handoff-schema.test.ts:5556-5591`, test `pretool-skill creates declared output directories before enforcement`. Its real hook subprocess is refused for missing receiving-contract inputs and route, then lines 5590-5591 require both output directories to exist anyway. The merge run reports `Expected: true`, `Received: false`, and `handoff-schema-invalid`. This contradicts brief criterion 1, which requires no new output directories for a refused dispatch, and makes the required merge check red (3737 pass, 1 fail).

The cause is the leaf's deliberate move of mkdir after enforcement, not an unrelated intermittent failure, so no retry is warranted. B corrects no test expectation at merge. Handed F2 to A to correct or retire the obsolete expectation with brief criterion 1 as the source, preserving admitted-dispatch coverage in pretool-skill.test.ts. No push or completion broadcast occurred. Completion-owner context gathered from agent-latitude/ISSUE.md and all six leaf briefs.

## 2026-10-16 check.review after check.fix

Base: 4eb9edec683936980a17d0847b046959c891e41b.
Prior merge-reviewed head: a94903351a06816491a1b3d5f45ebcf0a0fc059a.
Reviewed repair head: d61a8993be0d427a3c850d85e05d8a7d521db09e.
Verdict: ready. No new Fixes or Nits.

Computed `git range-diff 4eb9edec683936980a17d0847b046959c891e41b..a94903351a06816491a1b3d5f45ebcf0a0fc059a 4eb9edec683936980a17d0847b046959c891e41b..d61a8993be0d427a3c850d85e05d8a7d521db09e` after A's reported refresh. It shows all four prior commits unchanged and only d61a8993b added. Reviewed that repair only. `check recheck-b-diff: 0 implementation/check-recheck-b-diff-1792159652483-1819122.log` retains the range-diff, complete repair diff, trailer, clean worktree and current contract text; read back through akrogon log.

F1 remains resolved. F2 is resolved by deleting the obsolete test, which required new directories after a refused dispatch and directly contradicted brief criterion 1. The retained hook-boundary cases in pretool-skill.test.ts cover both refusal without creation and admitted creation inside an open window. No product behavior, runner configuration or other assertion was changed. No documented behavior changed in this repair; invoke-contract.md still describes the correct order.

New trailer accepted: `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts deleted "pretool-skill creates declared output directories before enforcement"; brief criterion 1 contradicts it; merge verify red (implementation/check-verify-1792159527722-1699374.log, Expected true, Received false, handoff-schema-invalid)`. The path matches the previously inspected src/test-files.ts rule. The cited criterion and observed merge failure justify retiring the old expectation.

Read the following current evidence through akrogon log:

- `check repro: 1 implementation/check-repro-1792159573074-1764859.log`: `bun test --timeout=30000 ./.claude/hooks/tests/validate-handoff-schema.test.ts` on rejected head a94903351, 327 pass and the obsolete case fails.
- `check repro-rerun: 0 implementation/check-repro-rerun-1792159589401-1789001.log`: the same command and arguments on repair head d61a8993b, 327 pass and 0 fail.
- `check criteria: 0 implementation/check-criteria-1792159592985-1790965.log`: the planned pretool-skill test command on repair head, 44 pass and 0 fail, including all five directory criteria.
- `check cheap: 0 implementation/check-cheap-1792159621506-1795004.log`: configured checks through akrogon verify, green on repair head.

The implementation report records the original configured merge command, rejected base/head, exact smaller reproducing command and its red result, rerun base/head and green result. Both rejected and rerun bases are 4eb9edec6. The green runs follow the final repair. The full merge command remains for the next merge attempt. No rerun is needed for this review, no operator action is open, and B holds no reusable Nit.

## 2026-10-16 merge attempt ccc30bf4-1f93-4bb7-b889-b12105128e3d

Applied memberless top / tested head: d61a8993be0d427a3c850d85e05d8a7d521db09e.
Built-on base: 4eb9edec683936980a17d0847b046959c891e41b. Worktree clean at start. No fetch, rebase or code changes were made during this applied-top pass.

`akrogon verify --attempt ccc30bf4-1f93-4bb7-b889-b12105128e3d` exited 0 and printed `verify merge d61a8993be0d427a3c850d85e05d8a7d521db09e: green`. Retained merge-check evidence: `implementation/check-verify-1792160004498-1854810.log`, read back through akrogon log. Full framework verification passed, including the hook suite and core integration checks. No advisory checks are configured.

`akrogon phase output-dirs-after-admission merged --slot B --check --attempt ccc30bf4-1f93-4bb7-b889-b12105128e3d` returned `ok`, accepting the receipt and Test-Change citations. Completion-owner context is agent-latitude/ISSUE.md and the six leaf briefs gathered in the preceding merge pass. Proceeding with the command-owned fast-forward push.
