# Review B

Phase: `check.review`, initial blind review. Verdict: **fix**.

Base: `6a8e5a85b1857af3478ec38929567ba221ee7be7`.
Reviewed head: `e88602765062721e112397df766c62e96686f2e4`.

## Findings

### F1 — Criterion 3 lacks proof through both runners

Brief criterion 3 requires per-site and network-comparison runs to reject schema-invalid emitted artifacts and uncalibrated thresholds before checks. The sole `POST_AUDIT_VALIDATION_FAILED` fixture (`test/run-fixtures.ts:3470`) invokes only `runPerSite`. The recorded `THRESHOLDS_NOT_CALIBRATED` fixture (`:2770`) invokes the retained exported `preflight` directly, not either runner. No network-comparison schema-refusal fixture exists. Consequently the tests would remain green if network-comparison stopped calling `validatePostAudit`, or either runner stopped calling preflight. This is an uncovered explicit done outcome, not an optional coverage request.

Add cases using the existing fixture runner for network-comparison schema refusal and uncalibrated thresholds through both public runners, asserting that audit checks have not run. Record current passing runs and deliberate-break evidence. No new machinery is needed. The implementation's calls currently remain in place, but source inspection does not replace the required criterion proof.

Evidence: `check review-b-contracts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/audit-route-steps/audit-route-steps/implementation/check-review-b-contracts-1792696473280-2514760.log`; `check review-b-evidence-summary: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/audit-route-steps/audit-route-steps/implementation/check-review-b-evidence-summary-1792696504057-2544828.log`. The latter reads the recorded proof logs: only `PASS POST_AUDIT_VALIDATION_FAILED` and `PASS THRESHOLDS_NOT_CALIBRATED`, traced to the cases above.

### F2 — Corrected criterion-1 command fails its equivalence guard

The correction in `plan.md` and `implementation/report.md` requires the skill name on the same line as a removed subroutine reference. The real original SKILL.md catalog rows use only `validation/preflight` and `validation/post-audit`. Feeding those exact rows from the base commit to the corrected grep detects neither. Restoring either row in the live catalog would therefore leave this corrected proof green while a worker receives a reference to a deleted subroutine, violating criterion 1. The report's claim that restored removed subroutine IDs fail this command is false.

The correction appropriately excludes unrelated skills, but must also search this skill's own files for its relative removed references. Correct the proof command and record actual equivalence evidence using the original catalog rows. This is a proof-command correction under `plan-issue`'s synthesis rule, not a request to add product behavior or a prose assertion test.

Evidence: `check review-b-removal-proof-executed: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/audit-route-steps/audit-route-steps/implementation/check-review-b-removal-proof-executed-1792696531394-2559760.log`. Output: both original catalog rows report `forbidden reference detected=False`. The same probe confirms all four deleted files are absent and the current corrected grep finds no matches.

## Other review results

The current code removes the duplicate entry points and their manifest rows. Both strict runners retain their in-process preflight and post-audit validation. `failureConfig` avoids resolving an absent config path, and the recorded criterion-2 cases demonstrate EISDIR before the fix and named `MISSING_INPUTS` failure logs afterward for both modes. The worktree is clean. No AREA.md or lesson retirement is in this diff.

Read the changed SKILL.md, unchanged per-site/network-comparison phase docs, quick-reference references, and area/index pointers. The documented dispatch now names only the route phase. Generic references to in-process preflight/post-audit behavior remain valid. No additional documentation defect found within scope.

The implementation report records `akrogon verify` green at the reviewed head, with `check cheap: 0` in `implementation/check-cheap-1792696386891-2375824.log`, read back through `akrogon log`. It includes skill scans/typechecks and hook tests. No configured check failed. No full-suite rerun was needed because the head and tests have not changed. Criterion-2 and criterion-3 proof logs were also read back. The narrower `POST_AUDIT` filter executes the same sole schema-refusal case as planned `VALIDATION`, but that case does not cover the missing outcomes in F1.

## Test-Change trailers

- `dca50fb625b691e0a3f962a04734b25e266e79af`: `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` cites plan.synthesis, replacement of the removed postAudit fixture with a real-run collision, and the two absent-config cases. Accepted against locked design's explicit replacement instruction and brief criterion 2. The replacement still catches per-site schema refusal. F1 concerns the remaining criterion outcomes.
- `e88602765062721e112397df766c62e96686f2e4`: `.claude/hooks/tests/validate-handoff-schema.test.ts` cites plan D1 and deletion of manifest rows whose files are removed. Accepted against locked design's owned manifest edits. Retaining the rows would make the manifest loader open deleted files.

Both changed existing test paths match `src/test-files.ts`'s segment rule. Proof runs postdate the final test changes. No tests or runner configuration were disabled by the diff.

## Operator actions

None.

## check.repair — 2026-10-22

Read both initial reviews, the brief, design, plan and implementation report. A recorded no Fixes. B's F1 and F2 remain open at unchanged head `e88602765062721e112397df766c62e96686f2e4`.

No Fix falls within B's repair scope. No code, tests, plan or proof commands changed, and no repair commit was made. Existing green evidence is retained without rerunning checks. There are no operator actions or missing proof machinery. The required next phase is `check.fix` for A's proof work.

### Handed to A

- **F1:** Brief criterion 3 needs cases in the existing `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` runner for network-comparison schema refusal and uncalibrated thresholds through both public runners before any check runs, with current passing and deliberate-break evidence. Exception: a criterion whose proof lacks only cases or recordings executable by existing machinery belongs to A.
- **F2:** Correct criterion 1's removal command so it also catches relative removed references within this skill, and record equivalence evidence using the original catalog rows. Exception: proof-command corrections under `plan-issue`'s synthesis rule belong to A.

## check.review re-check — 2026-10-22

Verdict: **ready**. F1 and F2 are resolved. No new Fixes, Nits or operator actions.

Prior base/head: `6a8e5a85b1857af3478ec38929567ba221ee7be7` / `e88602765062721e112397df766c62e96686f2e4`.
Handed-off base/head: `4a579e31bf1518e7e51631661a5745365ff64a89` / `f3beea6df57764467245b25459d6cfb049a746cb`.

Computed `git range-diff 6a8e5a85b1857af3478ec38929567ba221ee7be7..e88602765062721e112397df766c62e96686f2e4 4a579e31bf1518e7e51631661a5745365ff64a89..f3beea6df57764467245b25459d6cfb049a746cb`. Both prior leaf commits are unchanged after rebase. The only added commit is `f3beea6df`, adding three fixture cases. Reviewed that repair plus the plan/report proof correction, excluding main's unrelated commits. No product behavior or documented behavior changed in this repair. No AREA.md or lesson retirement changed.

### Findings resolved

- **F1:** The new network-comparison collision case reaches schema refusal through the real runner. New threshold cases invoke both public runners, assert the halt, and inspect failure outputs. Current committed-head logs show both schema-refusal cases and all three threshold cases passing. Each new runner case has a recorded deliberate break that fails that case when its respective in-process validation/preflight call is removed. Existing expectations and the fixture runner remain unchanged.
- **F2:** The corrected command retains file-absence checks and qualified external references, and adds a skill-local search for relative subroutine IDs. The report records old/new commands, reason and actual equivalence evidence. The identical command fails against the two original catalog rows restored in a scratch file within the skill directory. That file is absent now. The correction satisfies the synthesis equivalence rule.

### Evidence

- `check recheck-b-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/audit-route-steps/audit-route-steps/implementation/check-recheck-b-range-1792696936063-2648839.log` — range-diff, repair diff and trailers.
- `check recheck-b-logs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/audit-route-steps/audit-route-steps/implementation/check-recheck-b-logs-1792696936526-2648903.log` — read-back of all three deliberate-break logs, criterion-1 green and restored-row red logs, and committed-head criterion-2/3 green logs. The deliberate breaks are expected failures with causal fit, not configured check failures.
- `check recheck-b-final-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/audit-route-steps/audit-route-steps/implementation/check-recheck-b-final-evidence-1792696944457-2651640.log` — read-back of review evidence and the current `akrogon verify` cheap log, clean worktree, scratch absence and exact base SHA.
- Reported `akrogon verify` receipt is green on `f3beea6df57764467245b25459d6cfb049a746cb`, with `check cheap: 0` at `implementation/check-cheap-1792696887006-2623186.log`, read through `akrogon log`. Criterion-2 green log is `implementation/check-criterion2-absent-config-1792696851031-2622317.log`; criterion-3 green logs are `implementation/check-criterion3-postaudit-1792696851645-2622423.log` and `implementation/check-criterion3-thresholds-1792696852000-2622626.log`. These runs follow the final fixture edits and are recorded on the committed head. No code changed during re-check, so no duplicate test run was needed.

### Test-Change judgment

`f3beea6df` carries `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts check.fix F1 (review-B.md): ...`. Accepted against brief criterion 3 and F1: it adds the missing boundary cases without changing existing assertions. The two unchanged rebased commits retain their previously accepted trailers. No reusable Nit remains to record.

## Merge attempt — 2026-10-22

Attempt: `0f5c2208-fccb-4d04-ac2c-34862dbe771e`. Applied target/base: `4a579e31bf1518e7e51631661a5745365ff64a89`. Reviewed/tested top: `f3beea6df57764467245b25459d6cfb049a746cb`. No rebase, fetch or code edit was performed by B.

The land run `d988cd6b-9218-4e15-afb4-59412efa9e9f` failed command `bun run framework:verify`, exit 1, log `implementation/check-verify-1792697314821-2661895.log`, read via `akrogon log`. The configured wrapper is `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''`.

Failing output: `test:meta-content-coverage | (fail) (unnamed) [5941.23ms]` followed by `a beforeEach/afterEach hook timed out for this test`; the same run reports `test:remote-image | [FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` and `remote-image: 1 assertion(s) failed`.

Judgment: no plausible cause in this leaf's audit-route removal/config guard/fixture diff. Neither the meta-content-coverage tests, remote-image tests, their runner configuration nor their dependencies changed. Evidence: `check merge-b-red-cause: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/audit-route-steps/audit-route-steps/implementation/check-merge-b-red-cause-1792697358796-3360848.log`, read back for changed paths; supplementary surrounding output in `check merge-b-red-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/audit-route-steps/audit-route-steps/implementation/check-merge-b-red-context-1792697366741-3361740.log`.

Started the required unchanged-head retry with `akrogon verify --attempt 0f5c2208-fccb-4d04-ac2c-34862dbe771e`.

Retry run `dc74f6ad-860f-4c1e-b046-7ae7b41c6121` completed green on the identical head and tree (`78de240e9b53d931e9a100aac717d74cade507e6`): `verify merge f3beea6df57764467245b25459d6cfb049a746cb: green`. Command `bun run framework:verify` exited 0; log `implementation/check-verify-1792697690456-3360955.log`, read via `akrogon log`. The first red run is **inconsistent**. No code repair or known-red comparison is needed. Both run records and clean HEAD are captured by `check merge-b-retry-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/audit-route-steps/audit-route-steps/implementation/check-merge-b-retry-receipt-1792697698105-195084.log`.

The green log also emits the remote-image negative assertion text, so that text is not an independent merge failure. The actual inconsistent failure was the content-coverage hook timeout; the retry reports 69 passing and zero failing tests there. Final `merged --check --attempt 0f5c2208-fccb-4d04-ac2c-34862dbe771e` returned `ok`.
