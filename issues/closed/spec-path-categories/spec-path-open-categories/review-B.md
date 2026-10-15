# Review B: spec-path-open-categories

Date: 2026-10-13. Phase: check.review. Verdict: fix.
Base: `5870a83d16328d25fd878834351dea6dce837eb6`.
Reviewed head: `3e49482dfdf5d34c6631183bf72db771f77e4b44`.

## Scope and verification

Read registered config, authoritative brief, plan including implementation notes, design, report, ponytail guidance, affected hook/workflow area entry points, architecture and validation docs, and the shared-deliverables handoff example. Debate was disabled, so positions-B/rebuttal-B are absent as expected. Reviewed the entire 13-file diff. No AREA.md or lesson deletion is in the diff. Existing documentation describes the retained structural and shared lanes without contradicting the open-category behavior; no documentation Fix identified.

The worktree was clean before and after review. No implementation edits or commits were made. Temporary proof fixtures were created under TMPDIR through the existing createTempProjectRoot harness and removed in finally; the temporary probe script was removed. No external mutation or grant was needed.

Ran printed locked setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, exit 0, no dependency changes.
Ran planned commands together: `bun test ./.claude/hooks/tests/validate-spec-path.test.ts ./.claude/hooks/tests/write-lane-reachability.test.ts`, exit 0, 42 pass / 0 fail, 241 assertions, 6.64s, on reviewed head. This addresses specific concerns in C5/C7; passing tests do not cover the defects below.

Inspected implementation/report.md and the retained test_changed, selftest and cheap logs. Latest selftest shows 3741 pass / 0 fail on the final head. Earlier test_changed/cheap runs precede the final fixture repair; the report also records current step-commit and gate-receipts replay runs, and the final full selftest exercises both changed fixtures. No planned test was filtered or disabled. The changed receipt script is already reached through the blocking selftest, not only merge checks. C1 red-before evidence is recorded in plan.md for the pre-product test commit, and the current run confirms the five paths pass.

Independent boundary probes are retained in `implementation/review-B-probes.log`. They invoke the current validateSpecPath and scanLiveWriteLaneReachability against a temporary copy of shipped skills/workspaces, rather than a copied pattern implementation. Baseline scan: no violations, placeholderRooted 84.

## Fixes

### F1: Log writes incorrectly receive sibling-category advisories

Location: `.claude/hooks/validation/validate-spec-path.ts:659-670,691-695`.
Source/outcome: C5 explicitly requires no advisory for a log path. With the registered design skill and an existing `.spec/designn/logs/` sibling, validating `.spec/design/logs/design-create-design-system/2026-01-01-task.md` returns allowed plus an advisory suggesting designn. The exact result is in review-B-probes.log. The routine runs for every matched category, including logs, rather than limiting advice to deliverables/qa/context. Today this suggests moving a valid registered log into a category that violates its registry contract.
Criterion: brief C5, design advisory family restriction. Existing advisory tests omit the log negative and therefore pass despite this failure. Restrict the advisory to the three open families and add the boundary regression.

### F2: Subroutine violations report output indexes instead of source file lines

Location: `.claude/hooks/validation/validate-write-lane-reachability.ts:350-355`.
Source/outcome: C7 requires a deliberately blocked subroutine declaration to identify the source file, actual line and probed path. In a temporary copy of the shipped `test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md`, replaced the first outputs_written path at line 16 with `.spec/orchestrator/blocked.md`. The live scanner blocks it with the right file/path/label but reports line 1, the array index plus one. The saved probe shows expectedLine 16 versus source.line 1. Every later declaration has the same incorrect mapping, so users following the diagnostic land on unrelated header lines.
Criterion: brief C7 and D7 source coordinates. The existing blocked-probe test injects already-constructed probes with invented source coordinates and bypasses the collector, so it cannot catch this. Preserve actual YAML source lines and prove a blocked declaration through the live collector. The blueprint deliberate-block test likewise currently bypasses collection; fulfill the C7 deliberate source-file proof at that boundary when adding the collector regression.

### F3: Blueprint templates are excluded without being counted

Location: `.claude/hooks/validation/validate-write-lane-reachability.ts:369-370`.
Source/outcome: C7 explicitly requires `_template.md` to be reported once as a named count and never probed. The collector filters it out before incrementing any count. Removing the one shipped template from the temporary workspace copy leaves placeholderRooted unchanged at 84 (review-B-probes.log). Thus the live result omits the template from the promised excluded-input accounting.
Criterion: brief C7, plan D7, design Q5 amendment. Current tests assert only placeholderRooted > 0 and direct produces placeholder counts, so this template omission stays green. Count each excluded template once and prove that it contributes one without creating a violation.

## Test-Change trailers

The path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` covers every changed old hook test. All have trailers. Signature-only changes cite the required registry-category parameter. Removed agent-suggestion expectations and changed `.spec/not-real`/placeholder-rooted expectations cite the design and plan acceptance notes. The step-commit fixture rename preserves expectations and supplies the registry category newly required by batch-lane. These sources justify the changes. No unrelated assertion deletion identified.

```text
Test-Change: .claude/hooks/tests/step-commit.test.ts fixture worker renamed u4-skill to test-u4-skill so the synthetic repo registers the testing category the lane check now requires; no expectation changed
Test-Change: .claude/hooks/tests/write-lane-reachability.test.ts .spec/not-real assertion corrected to silent open-lane allow per the leaf's own criterion; DECLARATION_UNMATERIALIZABLE fixture changed to /.spec/x-[kind]-y/file.md because placeholder-rooted patterns are counted not probed (plan acceptance notes)
Test-Change: .claude/hooks/tests/write-lane-reachability.test.ts decideSpecPath calls gain the required registeredCategories parameter; .spec/not-real flips to allowed-with-advisory; did-you-mean-agent assertion removed with the helper; new cases for #231 paths, open categories, log-contract wording, scan probes, labelled violations and placeholder counting
Test-Change: .claude/hooks/tests/validate-spec-path.test.ts decideSpecPath calls gain registeredCategories; new sibling-advisory cases fixture .spec dirs under TAMDOMA_TEST_SPEC_ROOT
Test-Change: .claude/hooks/tests/activate-before-scaffold.test.ts decideSpecPath calls gain registeredCategories (literal administration set; fixture registry has only write-content)
Test-Change: .claude/hooks/tests/batch-assignment-staging.test.ts decideSpecPath calls gain registeredCategories from PREFIX_TO_CATEGORY
Test-Change: .claude/hooks/tests/batch-scripts.test.ts decideSpecPath call gains registeredCategories from PREFIX_TO_CATEGORY
Test-Change: .claude/hooks/tests/formspark-offer-path.test.ts decideSpecPath calls gain registeredCategories from PREFIX_TO_CATEGORY
Test-Change: .claude/hooks/tests/unit-execution-lanes.test.ts decideSpecPath call gains registeredCategories from its local prefix map
Test-Change: .claude/hooks/tests/validate-deploy-accounts.test.ts decideSpecPath calls gain registeredCategories from PREFIX_TO_CATEGORY
```

## Disposition

Verdict: fix for F1-F3. No Nits or operator actions. Request check.repair for slot B; command aggregation decides actual movement. No failed-check comparison is needed because review commands passed.

## 2026-10-13 check.repair (B)

Reviewed both initial reviews. A F1 is the same defect as B F2. Repaired B F1-F3, without modifying plan/design or unrelated code. No operator action or Handed to A item remains. A's cosmetic Nits were left unchanged; B holds no reusable Nit to record.

- F1: reproduction `7126e44bb`, fix `998a2c0ca`. Registered root/workspace logs with a close existing sibling now stay allowed without a typo advisory. `repair-B-F1-red.log`: 0 pass / 1 fail, received advisory instead of undefined. `repair-B-F1-green.log`: 12 pass / 0 fail.
- F2 / A F1: reproduction `f30b20466`, fix `c8f45cc93`. Subroutine source lines are derived from normalized file content at the outputs_written declaration rather than the array index. Live collector regression mutates copied shipped subroutine and blueprint sources and verifies each actual file/line/path/label. `repair-B-F2-red.log`: expected line 16, received 1; 0 pass / 1 fail. `repair-B-F2-green.log`: 32 pass / 0 fail, both source mutations caught and restored.
- F3: reproduction `412cabd63`, fix `48367c333`. Each `_template.md` contributes one excluded-input count, without probing its contents. `repair-B-F3-red.log`: expected count 85, received 84; 0 pass / 1 fail. `repair-B-F3-green.log`: 33 pass / 0 fail, count changes by one when the template is removed and remains one when two blocked literals are put inside it.

Every reproduction commit carries its required Test-Change trailer citing the finding and brief criterion. Each finding has separate reproduction and fix commits. All changed test files are proved after their latest edits.

Final planned criterion proof on head `48367c333`: `bun test ./.claude/hooks/tests/validate-spec-path.test.ts ./.claude/hooks/tests/write-lane-reachability.test.ts`, exit 0, 45 pass / 0 fail, 252 assertions, saved as `implementation/repair-B-criteria.log`. Covers the five C1 source paths, C2 open categories, C3 registered log restriction, C4 protected surfaces, C5 advisory positives/negatives including logs, and C7 live subroutine/blueprint/template cases. C6: `rg -n 'loadKnownAgents|getKnownAgents|reloadKnownAgents|suggestAgentCorrection|orchestratorPath|PREFIX_TO_CATEGORY|agent' .claude/hooks/validation/validate-spec-path.ts` exits 1 with no matches.

Blocking configured checks test_changed/selftest/cheap started on the final committed head with the exact configured locked setup and own-modules guard. They are queued behind the shared run permit. Their terminal results will be appended before phase movement. merge_checks were not run.

Configured selftest completed with exit 0 on repair head: 3744 pass / 0 fail, 24336 assertions across 256 files, 147.86s test time. Log: `implementation/check-selftest-1791904099575-2395013.log`. The full suite includes all three new regression tests and the live collector source mutations. test_changed and cheap remain pending.

Queue refresh: the installed akrogon permit implementation changed during the wait (four lanes, cheap/selftest exemption). Original test_changed PID 2378291 and cheap PID 2395012 remained queued without child runners; both cwd links pointed to this leaf worktree. Terminated only these two queued processes and restarted the same configured commands against current installed machinery. No test unit had run in either canceled admission, so these are queue cancellations rather than red-test comparison runs. Selftest already completed and was not restarted.

### Final verification and disposition

Repair head: `48367c33341aaeb1fff0c10f069338a6e8928d8a`. All three configured checks completed with exit 0 on this head:

- `test_changed`: PASS, `implementation/check-test_changed-1791908305863-524703.log`.
- `selftest`: PASS, `implementation/check-selftest-1791904099575-2395013.log`.
- `cheap`: PASS, `implementation/check-cheap-1791906732386-524680.log`.

Each command used `akrogon run-check --name '<name>' -- sh -c '<configured body>'`, where the body runs the configured frozen locked install, `akrogon guard own-modules`, then `bun run test:changed`, `bun run hooks:selftest` or `bun run framework:verify:cheap` respectively. The successful cheap run includes hooks:typecheck, contracts, parity and changed-read mapping checks. Selftest proves all 3744 tests on the latest test/helper/fixture content. test_changed completed its full configured affected-script scope. No skips or filters were applied to these blocking runs. No red comparison or base run was necessary.

All F1-F3 (including A F1) repaired and verified. No Handed to A items, open operator actions or B-held reusable Nits. Worktree clean after verification. Request merge for B.

## 2026-10-13 merge (B)

Attempt: `0c2b2f51-b0bd-49bf-8112-89ec57db8272`. Applied top: `48367c33341aaeb1fff0c10f069338a6e8928d8a`. Refreshed AKROGON_BASE: `5870a83d16328d25fd878834351dea6dce837eb6`. Batch has no carried members. Worktree clean and HEAD matches the recorded top. No commit, fetch or rebase performed.

All configured checks are named in merge_covers, so the only merge-stage command is configured merge_checks.verify: `akrogon run-check --name 'verify' -- sh -c '<configured body>'`, with the configured frozen locked install, `akrogon guard own-modules`, and `bun run framework:verify`. Started on the recorded top. Terminal evidence will follow before merged --check.

Merge verify first run exit 1: 3743 pass / 1 fail in hooks:selftest; only failed unit is cast-satellite-status-report/test/run-fixtures.ts routes scratch through os.tmpdir(), caused by SCALE_50_SITE timing threshold median <5000ms. First log: `implementation/check-verify-1791908859884-904143.log`. Renderer/fixture/timing asserter and scratch harness are absent from the stack diff, and the dry-run call chain does not call changed path validators. Judged no leaf cause. Wrote `merge-compare-verify.json` before retry; retrying exactly the same configured command once, without narrowing scope. Current base 5870a83d16328d25fd878834351dea6dce837eb6, current top 48367c33341aaeb1fff0c10f069338a6e8928d8a.

The one retry completed with exit 1, 3737 pass / 7 fail / 1 error; log `implementation/check-verify-1791910844268-2175216.log`. In addition to the status fixture now timing out at 180s (with a late null-child-exit assertion), retry failed the unchanged git 1ms deadline, shallow clone deadline, nested deployment cleanup deadline, guard signal test, Chrome prerequisite fixture and worker stillness observation. Their files and tested mechanisms are absent from this stack diff; no changes in the leaf call their timing/cleanup mechanisms. The clone failed before replay reached changed product code. First run passed the six additional units. The comparison remains unverified pending the required one base run, and timeout units cannot be claimed known-red. No test expectation or product code is edited at merge. Running the identical configured command once on batch base with this attempt; no further leaf retry.

Exact failing command and arguments (used unchanged for both with-change runs):

```sh
'akrogon' 'run-check' '--name' 'verify' '--' 'sh' '-c' 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Exact base comparison invocation:

```sh
'akrogon' 'base-run' '--base' '5870a83d16328d25fd878834351dea6dce837eb6' '--attempt' '0c2b2f51-b0bd-49bf-8112-89ec57db8272' '--' 'akrogon' 'run-check' '--name' 'verify' '--' 'sh' '-c' 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Both with-change runs targeted base `5870a83d16328d25fd878834351dea6dce837eb6` and top `48367c33341aaeb1fff0c10f069338a6e8928d8a`; no carried members or attributed leaf-code cause. Pending base comparison uses the same base and attempt.

### Merge comparison result and ending

The sole base run completed normally with exit 1 on 5870a83d16328d25fd878834351dea6dce837eb6, under this attempt. Log: implementation/base-cfc74dae-ebe1-4e34-aaa7-65107b705081.log. Baseline hooks:selftest: 3732 pass / 0 fail. Every unit from the seven retry failures passed on the base. However, baseline cheap hooks:parity failed nine different cases with null subprocess exits and individual 5s timeouts; parity ended 14 pass / 9 fail. Both with-change runs had passed those parity cases. These are variable timing/runtime failures, not evidence of a product defect caused by the leaf. The full command reached its terminal result, so the base run itself is complete; timed-out individual units are marked missing/unverified.

Per-unit outcomes (missing means a timeout prevented a complete unit result):

| Unit | First | Retry | Base | Verdict |
|---|---|---|---|---|
| .claude/hooks/tests/git-ops.test.ts :: gitStageFiles: timeoutMs is honored and failures never throw | pass | fail | pass | new |
| .claude/hooks/tests/check-shape-inline-trace.test.ts :: recorded skill source replays in a fresh shallow checkout without the source commit | pass | missing | pass | unverified |
| .claude/hooks/tests/scratch-writer-cleanup.test.ts :: .claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts removes its scratch root before process exit | pass | missing | pass | unverified |
| .claude/hooks/tests/run-with-root-state-guard.test.ts :: root-state-guard > process-group SIGTERM prints the stage line and re-raises the signal | pass | fail | pass | new |
| .claude/hooks/tests/prereq-fails.test.ts :: brief criterion 2: each proof runs and passes with the prerequisite present > run-fixtures headless-chrome case passes with Chrome on PATH | pass | fail | pass | new |
| .claude/hooks/tests/stop-excluded-worker.test.ts :: full-window stillness catches off-target writes | pass | fail | pass | new |
| .claude/hooks/tests/scratch-writer-isolation.test.ts :: cast-satellite-status-report/test/run-fixtures.ts routes scratch through os.tmpdir() | fail | missing | pass | unverified |
| .claude/hooks/tests/enforcement-parity.test.ts :: posttool-skill-baseline: skill_completion_sets_pending_log | pass | pass | missing | unverified |
| .claude/hooks/tests/enforcement-parity.test.ts :: posttool-skill-baseline: non_skill_tool_passthrough | pass | pass | missing | unverified |
| .claude/hooks/tests/enforcement-parity.test.ts :: pretool-skill-baseline: blocked_invalid_handoff_path | pass | pass | missing | unverified |
| .claude/hooks/tests/enforcement-parity.test.ts :: pretool-skill-baseline: allowed_valid_handoff | pass | pass | missing | unverified |
| .claude/hooks/tests/enforcement-parity.test.ts :: pretool-skill-baseline: blocked_occupied_slot | pass | pass | missing | unverified |
| .claude/hooks/tests/enforcement-parity.test.ts :: pretool-skill-baseline: blocked_unmapped_slot | pass | pass | missing | unverified |
| .claude/hooks/tests/enforcement-parity.test.ts :: write-edit-baseline: write_to_unmatched_spec_path_allowed | pass | pass | missing | unverified |
| .claude/hooks/tests/enforcement-parity.test.ts :: write-edit-baseline: write_to_protected_spec_path_blocked | pass | pass | missing | unverified |
| .claude/hooks/tests/enforcement-parity.test.ts :: write-edit-baseline: write_partner_identity_valid_slug_allowed | pass | pass | missing | unverified |

merge-compare-verify.json contains the exact command/arguments/cwd/scope/material conditions, attempt, revisions, completeness, all three logs and each failing unit outcome. No unit qualifies as known-red. Four completed retry-only failures are classified new by the comparison rule (base passed), without attributing their cause to this diff; twelve timeout or base-only failures remain unverified. The cleanup unit has a missing retry outcome because its nested deploy test timed out. The cast fixture late null-child-exit error is accounted for in its missing retry outcome. No extra retry, narrower run or second base run was performed.

Merge-stage merge_checks.verify remains red. The pending core stage was not proven because fast verification failed. No code or test expectation was changed at merge, HEAD remains the tested top and the worktree is clean. No culprit leaf code is established, so this is the unattributed red-check ending with no carried members: request check.fix for the holder under attempt 0c2b2f51-b0bd-49bf-8112-89ec57db8272. Rejected base: 5870a83d16328d25fd878834351dea6dce837eb6. Rejected top and saved holder/restored head: 48367c33341aaeb1fff0c10f069338a6e8928d8a. The exact rejected command and all logs above are the replay evidence for A. No push, closure or broadcast occurred.

## 2026-10-13 check.review re-check (B)

Verdict: ready. Prior merge-reviewed base: 5870a83d16328d25fd878834351dea6dce837eb6; prior merge-reviewed/saved head: 48367c33341aaeb1fff0c10f069338a6e8928d8a. A handed off the same base and head. HEAD is unchanged, the worktree is clean, and git diff 48367c33341aaeb1fff0c10f069338a6e8928d8a...HEAD is empty. No branch refresh, conflict resolution or added/changed commit is reported, so no range-diff is needed and no new Test-Change trailers exist. This re-check is limited to the verification repair evidence, with no repeated initial implementation review.

Read A's check.fix report entry and the complete retained replay log implementation/check-verify-1791919932340-1224748.log. The report identifies rejected attempt 0c2b2f51-b0bd-49bf-8112-89ec57db8272, rejected base/head through the merge ending, the exact rejected command and arguments, the rerun on that same recorded base/head, and exit 0. The log's schema-version baseline confirms those full base/head SHAs. Fast verification and both core/rest groups finish, with 3744 hook tests passing and no failed-test lines. Independently matched each of the 16 comparison unit names to a passing result in the current replay log. The previously incomplete core-stage proof is now present.

F1-F3 (including A F1) remain repaired on unchanged code and tests, already verified in check.repair. The unattributed merge verification failure is resolved by A's current full replay. No planned test, helper, fixture or runner changed or was filtered; the latest run remains current for all existing evidence. No required replay evidence is missing. No new defect, Nit or operator action is found. The earlier red comparison is historical evidence, not a known-red waiver for the rerun. No check rerun by B is needed because there is no code change, missing evidence or unresolved specific concern.

Request merge with ready verdict.

## 2026-10-13 merge retry (B)

Attempt: 4339a99e-d60a-4ce6-8066-bdca641bdbb2. Applied top and HEAD: 48367c33341aaeb1fff0c10f069338a6e8928d8a. Refreshed AKROGON_BASE and batch built_on: 5870a83d16328d25fd878834351dea6dce837eb6. No carried members. Worktree clean. No fetch, rebase or commit performed.

Reuse the successful exact configured merge_checks.verify replay implementation/check-verify-1791919932340-1224748.log, exit 0, independently verified during B's immediately preceding re-check. Base, head, stack membership, repository configuration and command/arguments are identical; neither code nor integration changed. This is the merge skill's unchanged-successful-check reuse rule. All checks are covered by verify via merge_covers. The previous comparison is not submitted as a known-red waiver. The replay proves all stages, 3744 hook tests and all 16 earlier comparison units passing. Request merged --check under the new attempt to validate trailers and record the tested top.

New-attempt merged --check returned ok (exit 0), validating the tested top and all Test-Change trailers. Completion owner brief gathered: standalone issue spec-path-categories, whose only leaf is spec-path-open-categories and whose source is Tamdoma/tamdoma-framework#231. Request the command-owned push and completion under this attempt.
