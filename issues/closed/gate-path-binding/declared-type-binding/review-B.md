# Review B: declared-type-binding

Date: 2026-10-17. Phase: check.review. Verdict: **fix**.

Base: `d8815709c00bdb0d42c238ba16195219f9d12aff`.
Reviewed head: `7205cfa9ba54be69c37d1ac703e5d80fe60dd619`.
Reviewed the whole diff, brief, design, plan and implementation report. Debate is off, so positions/rebuttal artifacts are absent as expected. No peer review was read. No source edits or commits were made.

## Fixes

### F1: criterion 6 skips declarations in disabled and non-blocking gates

Location: `.claude/hooks/tests/gate-route-binding-live-list.test.ts:167`.

The new declaration census skips a gate when `enabled === false` or `blocking !== true`. Brief criterion 6 requires every placeholder in the five real gate files to resolve to a declared type, and requires adding an undeclared placeholder to fail the check. This outcome has no proof for the skipped gates. Runtime launch selection is separate from the requested static declaration census.

Concrete criterion scenario: in an isolated archive of the reviewed head, add two otherwise valid script gates to the real Astro verification-gates file, one disabled and blocking, one non-blocking. Their args reference `${review_missing_disabled}` and `${review_missing_advisory}`, neither declared. Run the existing declaration test. It passes with 31 assertions. The kept log prints both modified gate objects and the isolated SOURCE_ROOT, establishing that the test read the intended file. The temporary archive was removed on exit.

Evidence: `check b-c6-probe-verified-input: 0 implementation/check-b-c6-probe-verified-input-1792252733209-1748664.log` (read back with `akrogon log`). Test result: `1 pass`, `0 fail` despite both undeclared placeholders.

Control: add `${review_missing_active}` to the enabled blocking `default-404` gate in another isolated archive. The same declaration test fails at line 178, `declared.has(key)`, as expected. Evidence: `check b-c6-active-control-verified: 0 implementation/check-b-c6-active-control-verified-1792252739989-1764793.log` (read back). The wrapper's exit 0 confirms the expected nonzero test exit, not a passing test.

Consequence today: the criterion-6 check accepts gate-file declarations outside its enabled/blocking subset without validating them. This is a named done-criterion failure, not a claim that a currently enabled production gate is broken. Repair the census to inspect all gate entries and prove an undeclared placeholder is rejected through the actual file-reading check. The sentinel map lookup at line 160 does not exercise this case. This changes an existing test expectation/coverage contract and belongs with A under the test-proof rules.

## Verification

All paths below are relative to this leaf. Each cited log was read with `akrogon log`.

- C1-C4: `check c1-c4-rerun: 0 implementation/check-c1-c4-rerun-1792252457462-1197640.log`, 8 tests pass after the final loader repair. Covers real analytics script, rooted/dotted paths, suffix/literal argv, evidence, string passthrough and undeclared/untyped no-launch cases.
- Fail-before evidence: `check c1-c4-declared-binding-red2: 1 implementation/check-c1-c4-declared-binding-red2-1792251873100-1138197.log`. The real rooted analytics case fails with `ANALYTICS_APPLY_BRANCH_MISSING: /.spec/testing/deliv/analytics-apply-branch.json`; suffix, evidence and binding-reason cases also fail. These are the planned pre-fix failures.
- C5: report's route-binding run predates the final loader change, so B reran the exact planned file on reviewed HEAD. `check b-c5-current: 0 implementation/check-b-c5-current-1792252697160-1642842.log`, 16 pass, including foreign-build and project-path-unbound codes.
- C6 baseline: `check c6-live-list-fix: 0 implementation/check-c6-live-list-fix-1792252454899-1196969.log`, 15 pass. Accepted for the existing enabled/blocking gate set only. F1 records the missing required outcome.
- R1: `check residue-runner-rerun: 0 implementation/check-residue-runner-rerun-1792252457789-1197739.log`, 22 pass after the final loader change.
- R2: `check verification-gates: 0 implementation/check-verification-gates-1792252458521-1197913.log`, 34 pass, including real posttool runner and design-system gate.
- R3: implementation's `akrogon verify` receipt is on reviewed HEAD. `check cheap: 0 implementation/check-cheap-1792252496309-1198891.log`. No code or runner change since that run requires repeating it. Planned proof commands are preserved and no planned tests or runner configuration were disabled in this diff.

Exploratory archive probes preceding the verified F1 probes were not acceptance runs: one lacked a workspace import, one lacked script fields on added gates, and initial literal placeholder probes were affected by environment expansion. Those results are discarded. The final probes build placeholder strings from character codes, print their exact input, and provide the positive control above. No unrelated suite failure is being accepted as known-red or inconsistent.

## Contracts and scope

The binder uses the shared path resolver for path declarations, preserves non-path values, fails missing declarations/types before script launch, and retains the dedicated dist_root resolver. Declarations cover the five current gate files. The whole-skill declaration scope and first-wins precedence follow the plan. Existing gate scripts remain untouched.

Opened `docs/reference-index.md`, hooks AREA, `.claude/docs/validation.md`, `.claude/workflow/orchestrator/invoke-contract.md` and its verification page. No documented gate-substitution behavior changed. No AREA.md changed, no lesson line was removed, and no live service action or grant was needed. No additional Nits or operator actions.

## Test-Change trailers

Applied `/home/ivan/Work/infra/akrogon/src/test-files.ts`: all three edited old test files match the test path rule. New test file needs no trailer. Trailers in base..HEAD:

Commit `b5284feea`:

1. `Test-Change: .claude/hooks/tests/gate-route-binding.test.ts declares token/project_path inputs and deliverable_dir/log_path subroutine outputs on the test-gate-worker fixture and expects absolute argv for path-typed keys plus an 'undeclared' reason; existing raw-substitution expectations change under declared-type binding per the declared-type-binding brief.` Accepted: brief criteria 3-5 and standing design explicitly replace raw substitution expectations.
2. `Test-Change: .claude/hooks/tests/gate-route-binding-live-list.test.ts gains the criterion-6 check that every placeholder in the five real gate files resolves to a declared type through loadDeclaredArgTypes.` Source is valid, but implementation of that outcome has F1.
3. `Test-Change: .claude/hooks/tests/residue-gate-runner.test.ts declares project_path on the fixture skill so its ${project_path} gate stays bound under the new rule.` Accepted: required by declared binding and criterion 5, without deleting regression protection.

Commit `6e930bd4a` repeats those citations in a final trailer block:

1. `Test-Change: .claude/hooks/tests/gate-route-binding.test.ts declares token/project_path inputs and deliverable_dir/log_path subroutine outputs on test-gate-worker and expects absolute argv plus an 'undeclared' reason. Source: declared-type-binding brief, declared-type binding changes expectations.` Accepted on the same cited source.
2. `Test-Change: .claude/hooks/tests/gate-route-binding-live-list.test.ts gains the criterion-6 live check that every real gate placeholder resolves to a declared type via loadDeclaredArgTypes. Source: declared-type-binding brief criterion 6.` Valid source, subject to F1.
3. `Test-Change: .claude/hooks/tests/residue-gate-runner.test.ts declares project_path on the fixture skill so its ${project_path} gate stays bound under declared-type binding. Source: declared-type-binding brief.` Accepted on the same cited source.

## Disposition

Request `check.repair` with verdict `fix` for F1. B should hand the test correction/proof case to A under the repair split. No product binding defect found in the reviewed head.

## 2026-10-17 check.repair

Read both initial reviews for `7205cfa9ba54be69c37d1ac703e5d80fe60dd619`. A reports no Fixes. B's F1 is the only Fix and requires a correction of the existing criterion-6 test, which check-issue assigns to A. No product repair, operator action, missing proof machinery or dependency on another leaf remains for B.

Confirmed HEAD is unchanged and the worktree is clean: `check b-repair-scope: 0 implementation/check-b-repair-scope-1792252870730-2243657.log`, read back with `akrogon log`. No code, test, helper, fixture, config or lockfile changed during this pass. No commits were made. Existing proof remains applicable, so no tests or full checks were rerun before handing off the outstanding proof correction.

### Handed to A

- **F1** — criterion 6: correct `.claude/hooks/tests/gate-route-binding-live-list.test.ts` to validate placeholders across all entries in the five real gate files, including disabled and non-blocking gates. Exception: correction of an existing test expectation. Existing tool: the planned `bun test ./.claude/hooks/tests/gate-route-binding-live-list.test.ts` runner and file-reading declaration check. Missing case: adding an undeclared placeholder to a disabled or non-blocking gate must make that check fail. Reuse the isolated archive probes recorded above for fail-before/pass-after evidence, preserve runtime gate-selection tests, cite brief criterion 6 in the test-change trailer, and record current proof plus `akrogon verify` after the correction.

Disposition: move to `check.fix` for A. F1 remains open pending that correction.

## 2026-10-17 check.review after check.fix

Verdict: **ready**. F1 is resolved. No new Fixes, Nits or operator actions.

Prior reviewed head / repair base: `7205cfa9ba54be69c37d1ac703e5d80fe60dd619`.
Reviewed repair head: `3172b8e9c6b0f40dd08c3c0dd3ce1dd6f770ce82`.
Original leaf base remains `d8815709c00bdb0d42c238ba16195219f9d12aff`.

Reviewed only the one repair commit, `3172b8e9c`. No branch refresh or merge rejection was reported, so no range-diff or rejected-run replay applies. The sole changed file is `.claude/hooks/tests/gate-route-binding-live-list.test.ts`. It removes enabled/blocking filtering from the declaration census, reuses the collector for real files and sentinel probes, and preserves the existing runtime gate-selection tests. No product code, fixtures, declarations or runner configuration changed. The current checkout is clean. Scope evidence: `check b-recheck-diff: 0 implementation/check-b-recheck-diff-1792253059673-2707959.log`, read back with `akrogon log`.

F1 proof: replayed B's original file-boundary scenario against an isolated archive of the repair head. Added undeclared placeholders to disabled and non-blocking gates in the real Astro gate JSON. The repaired declaration test now fails at `declared.has(key)` on line 190, whereas the initial review's identical scenario passed. The wrapper asserts the nonzero test exit. Evidence: `check b-recheck-f1-probe: 0 implementation/check-b-recheck-f1-probe-1792253092590-2755880.log`, read back. The temporary archive was removed on exit. This deliberate break verifies the newly required rejection through the actual file-reading check.

Current planned proof: `check c6-fix-rerun: 0 implementation/check-c6-fix-rerun-1792252980238-2626679.log`, read back, 15 pass and 111 assertions after the latest test edit. Current full checks: `check cheap: 0 implementation/check-cheap-1792253023416-2638747.log`, read back, from A's `akrogon verify` on repair head as recorded in the dated plan note. C1-C5 and regression evidence from the prior review remains applicable because none of its inputs changed. No additional full check run is needed.

Repair trailer: `Test-Change: .claude/hooks/tests/gate-route-binding-live-list.test.ts stops filtering gate entries by enabled/blocking so every placeholder in the five real gate files is checked, and adds probe assertions that an undeclared sentinel in disabled and non-blocking entries is collected. Source: declared-type-binding brief criterion 6, review-B F1.` Accepted: the source directly requires the corrected census. Earlier trailer judgments remain unchanged, with F1 now closed.

No AREA.md or documentation changed. The repair changes test coverage only, so no documented behavior changed. B holds no reusable Nit to record. Request `merge` with verdict `ready`.

## 2026-10-17 merge: full verification red

Attempt: `4d3c1261-a635-4805-9dca-dde013d8db62`. Applied top, no members.
Built-on / rebase target: `d8815709c00bdb0d42c238ba16195219f9d12aff`.
Tested head: `3172b8e9c6b0f40dd08c3c0dd3ce1dd6f770ce82`.
Worktree remained clean. No fetch, rebase, source changes or commits by B.

Ran `akrogon verify --attempt 4d3c1261-a635-4805-9dca-dde013d8db62`. Setup passed. Configured merge command failed:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Evidence: `verify verify: 1 implementation/check-verify-1792253278801-3012310.log`, read with `akrogon log`. Full hooks suite: 3786 pass, 1 fail. Failed test: `input-manifest-vocabulary > live subroutine manifests carry no unlisted required-vs-optional conflicts`, `.claude/hooks/tests/validate-handoff-schema.test.ts:2519` (assertion at 2526).

### F2: newly optional skill inputs conflict with subroutine-required inputs

The leaf adds optional `design_system_path` to the design-system skill and optional `project_path` to Astro. The live manifest scan now reports six new conflicts:

- `design-create-design-system/targeted/apply-change:design_system_path`
- `dev-build-astro/analytics/apply-config:project_path`
- `dev-build-astro/analytics/consent-lifecycle:project_path`
- `dev-build-astro/analytics/ga4-direct:project_path`
- `dev-build-astro/analytics/gtm:project_path`
- `dev-build-astro/phases/build-mockup:project_path`

Failure excerpt: `New subroutine-required keys the owning skill marks optional`. The test expected no unlisted conflicts and received these six. Real source is the production manifests read by the required merge check, and the causal diff is the leaf's new optional declarations in the two SKILL.md files. This blocks the configured merge check. It is not an unrelated baseline failure, so no unchanged-head retry or known-red run applies.

Reproduction for A: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts --test-name-pattern 'live subroutine manifests carry no unlisted required-vs-optional conflicts'` through `akrogon run-check`, followed after repair by the exact rejected merge command above. Preserve the brief's typed declaration requirements and resolve the required/optional contract. Any proposed correction to the existing test expectation belongs to A. This needs contract judgment, not mechanical generated output, lint, a version bump or re-recording, so B makes no merge-time repair.

Completion owner context gathered: `gate-path-binding/ISSUE.md` names this leaf as its sole child, and the leaf brief was read. No push, completion or broadcast occurred. Route to `check.fix` under this attempt for F2. A must record the reproducing command red on the rejected head, the target/head above, the repaired base/head and the current green rerun evidence required after a red merge.

## 2026-10-17 check.review after F2 repair

Verdict: **fix** for F3 (missing required red-merge rerun evidence). F1 stays resolved. F2's manifest defect is repaired by the inspected code and focused proofs.

Repair base / rejected head: `3172b8e9c6b0f40dd08c3c0dd3ce1dd6f770ce82`.
Reviewed head: `7012dba714ea7a462d9a44a218561773e1ee0dca`.
Original and current leaf base: `d8815709c00bdb0d42c238ba16195219f9d12aff`.
No branch refresh is reported, so no range-diff applies. Reviewed only commit `7012dba71`, which changes two skill manifests and no tests. The path declarations move from optional inputs into existing-style subroutine-conditioned required variants. The binder already reads variants[].required, so typed binding is retained while the six required/optional conflicts disappear. No new product defect found. No Test-Change trailer is required for these two SKILL.md files. Earlier trailer judgments stand. No AREA.md changed and no documented behavior changed.

Read current evidence with `akrogon log`:

- `check f2-conflict-red: 1 implementation/check-f2-conflict-red-1792253450611-3502151.log`: rejected head reproduces all six F2 conflicts.
- `check f2-conflict-fixed: 0 implementation/check-f2-conflict-fixed-1792253468456-3507205.log`: same focused conflict test now passes.
- `check f2-schema-full: 0 implementation/check-f2-schema-full-1792253475505-3509777.log`: 327 schema tests pass without changing test expectations.
- `check f2-c6-live-list: 0 implementation/check-f2-c6-live-list-1792253473887-3509238.log`: 15 live-list tests pass, preserving typed declarations and F1 repair.
- `check f2-binding-rerun: 0 implementation/check-f2-binding-rerun-1792253480138-3511728.log`: 8 binding tests pass.

### F3: required rejected-merge replay and implementation report are missing

Source: this leaf's rejected merge attempt `4d3c1261-a635-4805-9dca-dde013d8db62`, whose configured full `framework:verify` command exited 1 on `3172b8e9c`. Check-issue explicitly requires a re-check after a red merge to confirm that `implementation/report.md` records the rejected command, red reproducer and arguments, rejected base/head, rerun base/head and green result. Missing evidence is a Fix under that rule.

Current `implementation/report.md` still names head `7205cfa9b` and contains neither F2 nor the rejected/rerun evidence. The dated plan note records focused tests and `checks.cheap`, but no green replay of the exact rejected merge command. The only `implementation/check-verify*` log is the rejected run `check-verify-1792253278801-3012310.log`. Consequence: the broader check that rejected this leaf has not been shown green after repair, and the required repair report cannot establish that outcome. Focused schema success and cheap verification do not replace that command.

Required correction by A: rerun the exact configured merge command recorded in the preceding merge entry on the repaired head, then update `implementation/report.md` with its current green log, the red reproducer command and arguments, rejected base `d8815709c00bdb0d42c238ba16195219f9d12aff` / head `3172b8e9c6b0f40dd08c3c0dd3ce1dd6f770ce82`, and rerun base/head. No new test or product change is requested. Existing runner and dependencies are present. Under check-issue, the only non-merge runner of this merge-check replay is A's check.fix after a red merge, so B does not perform it in review.

No Nits or operator actions. Request `check.repair` with verdict `fix`; this missing capture/report belongs in B's `Handed to A` list under the repair split.

## 2026-10-17 check.repair for F3

Reviewed the latest re-check findings. F3 is the only open Fix. F1 and F2 remain resolved. HEAD is unchanged at `7012dba714ea7a462d9a44a218561773e1ee0dca`, with a clean worktree, confirmed by `check b-f3-repair-scope: 0 implementation/check-b-f3-repair-scope-1792253667220-3681966.log`, read back with `akrogon log`. No code edits, commits or repeated checks in this pass. No operator action or missing machinery blocks the proof.

### Handed to A

- **F3** — missing red-merge replay capture and report: use the existing configured `merge_checks.verify` command, exactly as recorded in the merge entry above, to replay the failed full `framework:verify` on the repaired head. Check-issue reserves that non-merge replay to A's check.fix after a red merge, and assigns a missing capture runnable by existing tools to A. Update `implementation/report.md` with the exact rejected command, red reproducer and arguments, original attempt `4d3c1261-a635-4805-9dca-dde013d8db62`, rejected base `d8815709c00bdb0d42c238ba16195219f9d12aff` / head `3172b8e9c6b0f40dd08c3c0dd3ce1dd6f770ce82`, rerun base/head, and the actual green result/log. The focused red/green logs already recorded above may be reused. No new test or product change is requested. If the replay exposes another failure, handle it before returning for re-check.

Disposition: move to `check.fix` for A. F3 remains open until the full replay and report are complete.

## 2026-10-17 check.review after F3 evidence repair

Verdict: **ready**. F3 is resolved. F1 and F2 remain resolved. No new Fixes, Nits or operator actions.

Prior and current reviewed head: `7012dba714ea7a462d9a44a218561773e1ee0dca`.
Leaf base: `d8815709c00bdb0d42c238ba16195219f9d12aff`.
No code diff, new commits or branch refresh. Worktree clean. The repair consists of the full-check replay and the `Red-merge replay (2026-10-17)` section added to `implementation/report.md`. Scope confirmation: `check b-f3-recheck-scope: 0 implementation/check-b-f3-recheck-scope-1792254594002-208080.log`.

The report now records the rejected attempt and command, rejected base/head, exact focused reproducer and arguments, repair commit, rerun base/head and green result. The replay uses the configured merge command's setup, own-modules guard and full `bun run framework:verify`, changing only the log label from `verify` to `verify-replay`. That label has no effect on the checked behavior.

Read `implementation/check-verify-replay-1792254558921-3888417.log` with `akrogon log`. Recorded result: `check verify-replay: 0`. The full suite proceeds through cheap checks, hooks and the remaining verification groups to completion. Hooks report 3787 pass, 0 fail across 269 files, including the previously failing required/optional manifest conflict check. The final verification group completes at 668.09 seconds. This supplies the broader green replay missing in F3 and exercises the unchanged F1/F2 repairs. No new run is needed on this unchanged head.

No test changes or additional trailers, no AREA.md changes, and no documented behavior changed. Prior trailer judgments and unaffected criterion proofs remain valid. B holds no reusable Nit. Request `merge` with verdict `ready`.

## 2026-10-17 merge: verification green on prepared top

Attempt: `3e57ef17-fd15-4be0-8517-abd3d5adf344`, no members.
Built-on base: `543fdd95695c47b7bc84f2de5932a1865a428866`.
Prior reviewed head: `7012dba714ea7a462d9a44a218561773e1ee0dca`.
Prepared and tested top: `43b77fab4c38d8c5699d241d64cf1e61c8d5472c`.

The command had already rebased the branch. B performed no fetch, rebase or source edit. `git range-diff d8815709c..7012dba71 543fdd95695c47b7bc84f2de5932a1865a428866..43b77fab4c38d8c5699d241d64cf1e61c8d5472c` shows all seven leaf commits unchanged. Evidence: `check b-merge2-scope: 0 implementation/check-b-merge2-scope-1792254624856-215677.log`, read back with `akrogon log`. Worktree is clean.

Ran `akrogon verify --attempt 3e57ef17-fd15-4be0-8517-abd3d5adf344`: green. Setup passed, then the configured full merge verification passed: `verify verify: 0 implementation/check-verify-1792255320561-215760.log`, read back with `akrogon log`. The remaining verification group finished at 632.17 seconds. The runner printed `verify merge 43b77fab4c38d8c5699d241d64cf1e61c8d5472c: green`. No advisory failures are configured. F1-F3 remain resolved.

Completion-owner context gathered before push: `gate-path-binding/ISSUE.md` lists this leaf as its sole child, and the leaf brief is loaded for the issue completion update. Proceed to receipt/trailer validation and lifecycle-owned push.
