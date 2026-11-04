# Review B

Date: 2026-11-01. Phase: check.review. Verdict: **fix**.

Base: `96998448691a551a577187c5fa1bb36202e498c9`.
Reviewed head: `4f6f32e783acc6ad13284fcf586595f841b508c8`.
Reviewed the whole four-file diff blind. No code edits or commits.

## Fixes

### F1 Correct the proof commands and their recorded coverage

Source: running the C1 command in `plan.md`'s done-criterion proof mapping uses `--only 'repeat until a run meets'`. The real runner uses case-sensitive `name.includes(ONLY)` (`run-fixtures.ts:145-149`), and the case is named `lighthouse repeat: until a run meets every floor` (`:3198`). The planned command runs zero cases and exits 1:

`check review-b-c1-planned: 1 implementation/check-review-b-c1-planned-1793516685556-1195682.log`

Read back with `akrogon log`. Error: `--only "repeat until a run meets" matched no fixture cases`.

The same selection mistake affects the C7 regression claim. `--only lighthouse` skips `LIGHTHOUSE_FLOOR_FAILED`, `sitemap noindex flag exempts only the seo floor`, `LIGHTHOUSE_RUN_FAILED`, and the other capitalized Lighthouse cases. The cited `check lh-regression: 0 implementation/check-lh-regression-1793516481565-1063620.log`, read with `akrogon log`, explicitly records those cases as SKIP. The implementation report nevertheless claims this log proves those legacy cases passed. That regression run also precedes the final edit to the test file and its queue helper.

Consequence today: a repair seat replaying C1's planned command cannot verify its criterion, and the plan/report attribute legacy replay coverage to a command that did not execute it. This violates the executable proof mapping and proof-command correction rule in `plan-issue`'s `plan.synthesis`, plus B's current-proof requirement. The report records no old/new command correction or equivalence evidence for replacing the per-criterion command with `lh-repeat-all`.

Required repair: A corrects the proof mapping and report under that rule, recording old command, replacement command, reason, and evidence that the intended cases run and the deliberate break still fails. Preserve the cases and product behavior. For C1, `--only 'until a run meets'` selects the intended test and passes on this head:

`check review-b-c1-selected: 0 implementation/check-review-b-c1-selected-1793516775883-1313843.log`

B also supplied the missing current full-suite evidence below, including the legacy cases. Reuse that evidence rather than claiming the lowercase filter ran them. This is a proof-command correction, so it belongs to A under the check.repair exceptions.

## Verification

- `check review-b-full-audit: 0 implementation/check-review-b-full-audit-1793516771836-1195681.log` — exact planned `bun run test:audit-satellite-network` on the reviewed head. Read back with `akrogon log`: 232 fixture cases passed, zero failed or skipped, followed by 87 Bun tests passed, zero failed. All seven repeat cases and the legacy scores-only/noindex cases passed. This supplies the full-suite result absent from A's report.
- `check lh-repeat-all: 0 implementation/check-lh-repeat-all-1793516570730-1119981.log` — read back, all seven new cases passed after the last test/helper edit. The recorded base reds C1-C4, C6-C7 and deliberate-break reds C4/C5 were also read back. They show the expected missing behavior or broken guard. C6's base red occurs because the base never attempts the second invocation, not because it parses its invalid JSON.
- Reused A's `akrogon verify` green on this exact head. Read its `check cheap: 0 implementation/check-cheap-1793516593218-1120269.log`, which records this base/head and completes the configured cheap suite, including typechecking and lint. No code changed afterward, so no repeat of configured checks was needed.
- `check review-b-setup: 0 implementation/check-review-b-setup-1793516680485-1192996.log` — configured frozen install under the worktree install lock before B's dependency-using proofs.
- `check review-b-proof-rule: 0 implementation/check-review-b-proof-rule-1793516692510-1206841.log` — proof-command correction contract and clean `git diff --check`.

## Behavior and documentation

The shared floor rule, per-page three-run bound, first-pass short circuit, independent category verdicts, noindex exemption, immediate parse-error halt, and passing/last scores selection match the brief and locked design. `user_agent` follows the selected scores. No product-code defect found.

Opened `docs/reference-index.md`, the skills area entry, both changed human docs, the audit skill entry, and the fixture-network recording documentation. Traced `collectLighthouseEvidence` through `collectSiteEvidence` into `lighthouse.json` and the recorded replay. The changed docs describe the implemented rule. Passing audits gain no durable artifact. The website gate is untouched. No `AREA.md` or lesson file is changed.

## Test-Change trailers

All old test-file changes match `src/test-files.ts` through the `test` path segment. Every applicable commit has its exact-path trailer:

- `c64090f38b`: `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts satellite-lighthouse-repeat criteria 1-7; new rerun cases and queue stub, no prior expectations changed` — accepted. Adds boundary cases for the brief without changing existing assertions.
- `d0db0e09ee`: `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts corrected wrong expectations in the planned cases: brief criterion 1's second run is 90 and criterion 4's page-2 hits the three-run cap` — accepted. C1 follows the brief's 80 then 90. C4 corrects per-page indexing and counts one index call plus three page-2 calls, retaining the exemption assertions.
- `4f6f32e783`: `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts lint useIterableCallbackReturn on the new helper; no expectation changed` — accepted. Callback braces satisfy the actual lint failure and preserve test behavior.

No planned test or runner configuration was disabled or removed. F1 concerns command selection and proof records.

## Nits and operator actions

None. No live or paid proof, credential, grant, or external fixture was required. No reusable Nit remains to record as a lesson.

## Disposition

Verdict: **fix**, request `check.repair`. F1 needs A's proof-command correction, with no product repair requested.

## 2026-11-01 check.repair

Read both initial reviews, the brief, locked design, plan and implementation report. A has no Fixes. B's F1 remains the only Fix. No operator actions are open.

`check repair-b-state: 0 implementation/check-repair-b-state-1793516954797-1411362.log` confirms HEAD remains `4f6f32e783acc6ad13284fcf586595f841b508c8`, with a clean worktree and no repair diff. Re-read F1's failing command log with `akrogon log`. The plan and report still contain the command-selection errors. No B-owned repair, code change or commit was needed. Existing green proof and configured-check evidence remain applicable, so no tests were repeated for this handoff.

### Handed to A

- F1: Correct C1's nonmatching filter and the C7 regression command/coverage claims, recording old/new commands, reason and equivalence evidence in the plan/report. This meets the check.repair exception for a needed proof-command correction under plan.synthesis. Reuse B's current full-suite and selected-C1 logs above.

Disposition: request `check.fix` for A's proof-command correction.

## 2026-11-01 check.review after check.fix

Verdict: **ready**. F1 is resolved. No new blocking finding, operator action or reusable Nit.

Prior and handed-off base: `96998448691a551a577187c5fa1bb36202e498c9`. Prior and reviewed head: `4f6f32e783acc6ad13284fcf586595f841b508c8`.

Reviewed only the repair: changes to the leaf's plan and implementation report. The worktree is clean and the code repair diff is empty. Because the report records a branch refresh, B independently ran `git range-diff 96998448691a551a577187c5fa1bb36202e498c9..4f6f32e783acc6ad13284fcf586595f841b508c8 96998448691a551a577187c5fa1bb36202e498c9..4f6f32e783acc6ad13284fcf586595f841b508c8`. All four commits are equal, with no added commits or conflict resolutions. Evidence: `check recheck-b-repair-diff: 0 implementation/check-recheck-b-repair-diff-1793517072088-1461465.log`.

F1 correction accepted under plan.synthesis:

- C1 now uses `--only 'until a run meets'`. The report records the old nonmatching command, replacement, reason and the same case's red/green evidence. Read back `check fix-c1-selected: 0 implementation/check-fix-c1-selected-1793517013464-1415017.log` with `akrogon log`: the intended C1 case passes.
- C7 legacy coverage now uses the already-planned `bun run test:audit-satellite-network`. The report explicitly withdraws the false coverage claim for the lowercase filter and cites `check review-b-full-audit: 0 implementation/check-review-b-full-audit-1793516771836-1195681.log`. Read back: the legacy floor, noindex and run-failure cases, every new repeat case, and the other Lighthouse cases all pass. This keeps the former selected cases and includes the previously skipped cases.
- The correction changes selection only. The runner, cases, helpers and product code are unchanged. B checked its selection and failure-propagation paths and read back the existing deliberate double-invocation break, `check lh-repeat-c5-break: 1 implementation/check-lh-repeat-c5-break-1793516211344-866135.log`, which fails the same single-run case included by the full command. The C1 base red already read in initial review remains applicable. Together with the current selected/full green logs, this satisfies the equivalence guard without repeating an unchanged product mutation.

No product behavior or human-facing product documentation changed in the repair. No new Test-Change trailer is required because there are no repair commits or test edits. The previously reviewed trailers remain accepted. No proof input changed after the current green logs. Reuse the existing green `akrogon verify` receipt on this exact head. No additional test run was needed.

Disposition: request `merge` with verdict **ready**.

## 2026-11-01 merge attempt ff3e83e7-4ef9-406c-ab7f-b8a47a35753a

Command-applied rebase target: `4256d3ca732e2a2ffdf89e0d013c4a5c304f4be3`. Tested top: `69609e78ba7c12734af6d0598a327bb8dd16c7b9`. Prior reviewed base/head: `96998448691a551a577187c5fa1bb36202e498c9` / `4f6f32e783acc6ad13284fcf586595f841b508c8`.

Worktree is clean at the recorded top. B did not fetch, rebase or change code. Independent range-diff shows all four leaf commits equal after rebase, with no conflict resolutions. `check merge-b-cause: 0 implementation/check-merge-b-cause-1793520483795-3532973.log`.

The land run's `akrogon verify --attempt ff3e83e7-4ef9-406c-ab7f-b8a47a35753a`, run `01d633c3-30a6-4bb8-97d0-d4930d862b8d`, failed its configured command exactly `bun run framework:verify` (exit 1). Read back `implementation/check-verify-1793520427607-3329220.log` with `akrogon log`. Real failing units:

- `test:satellite-update-discard`: four approval cases in `discard-update.test.ts` and `intent-approve.test.ts`. Representative failure: expected `SATELLITE_APPROVAL_REVIEW_ENVELOPE_INVALID`, received `SATELLITE_APPROVAL_STALE_AUDIT: network_id=discard-fixture-2026-q4 completed_at=2026-10-01T12:00:00.000Z ttl_days=30`. The fixture pins readiness to October 1 while its approval subprocess uses the wall clock. The other failures expect approval success, a failing-envelope error, or `PURCHASE_CAPS_MISSING`. These files and approval logic are outside the leaf's diff.
- `test:cf-workers-deploy`: `capture enforces its settle bound while a load handler blocks page tasks`, `deploy-core.test.ts:10275`, expected elapsed `< 1800`, received `2550`. The test and capture implementation are outside the leaf's diff.

Judgment: neither failure has a plausible cause in the four-file Lighthouse diff. Started the required unchanged-head retry, verify run `1268ffc4-4ae8-4980-adaf-dad9474d73be`. No base-red judgment is made until comparison completes.

Unchanged-head retry: `verify verify: 1 implementation/check-verify-1793520741457-3531961.log`, read with `akrogon log`. The same four approval tests fail, including the same stale-audit error. Every Lighthouse repeat case passes. The capture settle-bound test passes on retry, so its initial timing failure is inconsistent and is not filed as a base red. No leaf code change.

Started `akrogon verify --attempt ff3e83e7-4ef9-406c-ab7f-b8a47a35753a --known-red`. Run `c4e9994f-1a0b-47c1-b2b4-a90f2be763bd` compares retry head run `1268ffc4-4ae8-4980-adaf-dad9474d73be` with base `4256d3ca732e2a2ffdf89e0d013c4a5c304f4be3`, executing the same configured `bun run framework:verify` command. Its result is recorded below after completion.

Known-red comparison completed with exit 0: `verify known-red 69609e78ba7c12734af6d0598a327bb8dd16c7b9: pass`. Base command: `verify verify: 1 implementation/check-verify-1793521023441-3717924.log`. Read both the retry-head and base logs with `akrogon log`: each completes the full runner and names the same four real approval test failures. Their stale-audit errors and fixed fixture timestamp agree with the source trace. Base also shows the capture timing failure that passed on the head retry. Judgment agrees with the known-red result. No leaf done-criterion is red. No mechanical repair or test expectation change was made.

Lifecycle filing through seed-issue: root `akrogon.yaml` routes to `Tamdoma/tamdoma-framework`. Both required issue lookups, including one retry each, failed `401 Unauthorized` using the configured `gh` credential. Queries: author `@me`, `created:>=2026-10-30`, all states, limit 50; keywords `discard approve`, all states, limit 10. Logs: `check merge-b-intake-lookups: 1 implementation/check-merge-b-intake-lookups-1793520522830-3583946.log` and `check merge-b-intake-lookup-retry: 1 implementation/check-merge-b-intake-lookup-retry-1793520529309-3591592.log`.

Attempted one grouped report for the four timestamp-related failures with `gh issue create -R Tamdoma/tamdoma-framework --title 'Discard approval fixture tests fail with stale-audit errors during merge verification' --body-file -`. `check merge-b-file-base-red: 1 implementation/check-merge-b-file-base-red-1793521058559-3906283.log`: `HTTP 401: Requires authentication (https://api.github.com/graphql)`. No issue was created. The capture timing failure is not filed because it passed on the head retry. Filing failure does not change the known-red verification result.

Last operation: intake creation failed with HTTP 401 using the configured gh credential.
Next: none intake stopped with authentication failure; both required searches also failed.

Gathered all eight epic leaf briefs before the merge call: `check merge-b-completion-briefs: 0 implementation/check-merge-b-completion-briefs-1793520579842-3653533.log`.

Merge gate passed on the tested head: `check merge-b-gate: 0 implementation/check-merge-b-gate-1793521082443-3906765.log`, `akrogon phase satellite-lighthouse-repeat merged --slot B --check --attempt ff3e83e7-4ef9-406c-ab7f-b8a47a35753a` returned `ok`. Proceeding with the command-owned push under the same attempt.
