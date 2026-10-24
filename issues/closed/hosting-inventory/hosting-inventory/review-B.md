# Slot B review

Date: 2026-10-19
Phase: check.review, initial blind review
Base/target main: d73b7ba26c0288e1c79f7035f7e7ae7584728de1
Reviewed head: 72cb948bf31215c332a025590db903a2662a248a
Verdict: fix

Read brief.md, design.md, plan.md, readiness.yaml, the complete changed surfaces and their consumers, the reference index, the init skill, the satellite runbook and the teardown entrypoint documentation. implementation/report.md does not exist. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No repository code was changed or committed.

## Fixes

### F1 — Identical sheet reimport changes every account

Location: .claude/skills/_shared/libraries/hosting-ledger/index.ts:253-264.

Source: the operator's actual /home/ivan/Downloads/accounts.csv, through the same importSheet call used by import-sheet. Import it into memoryHostingLedger, read all account rows, wait 20 ms, import the identical bytes and compare the rows. The result is 19 changed accounts, with observed_at the only changed field. The counts are the expected 19 accounts, 19 enabled, 80 assignments and 8 networks.

Consequence: an ordinary repeat import writes new observation timestamps even though nothing changed. This violates the brief's identical-reimport contract and criterion 1's second-import-changes-nothing outcome. Both existing import tests compare counts/assignment rows but never compare the stored account rows, so they miss this failure.

Repair: omit updates for unchanged accounts, preserving their entire stored row. Prove unchanged account and assignment state on identical reimport, while retaining the one-way disable rule.

Evidence, read back with akrogon log:

`check review-b-import-idempotence: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-review-b-import-idempotence-1792438155413-3575165.log`

Excerpt: `identicalReimportChangedAccounts: 19`, `changedFields: [observed_at]`.

### F2 — The planned live suite exceeds the disposable-database grant

Location: .claude/skills/_shared/libraries/hosting-ledger/live.test.ts:37-53 and its five test bodies.

Source: criterion 8's planned invocation of the entire hosting-ledger directory with real env. Every live case calls openDisposable(), but deletion happens only in afterAll. The second case starts with the first database still alive, and a complete run creates five databases before any cleanup. readiness.yaml grants at most three databases per pass and one alive at a time. Criteria 1, 2 and 6 also name the same disposable database, whereas these cases each open another one.

Consequence: the committed proof cannot run as planned within its existing authorization. Additionally, one failed DELETE or absence assertion exits the cleanup loop and prevents cleanup of the remaining databases. The required list-by-name absence check is not performed. This blocks the grant bounds and criterion 9's success/failure cleanup outcome.

Repair within the existing grant: reuse the first disposable for the import/assign/release scenarios, use the other two for pin ordering and the 30-account case, and finish each database's cleanup before opening the next. Ensure a cleanup failure does not prevent attempts for other created IDs. Preserve UUIDs and both required absence read-backs in the proof record. This concerns the existing tests' fixture lifecycle, not absent proof machinery.

Evidence, read back with akrogon log:

`check review-b-init-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-review-b-init-tests-1792438112922-3570634.log`

No live operation was attempted during this review because the planned full invocation exceeds the recorded grant. No resource was created or retained by B.

### F3 — Teardown tests pass with the entire release call removed

Location: .claude/skills/admin-satellite-network-decommission/test/delete-worker-hosting.test.ts:70-161 and delete-worker-preload.ts.

Source: criterion 6's confirmed-delete, failed-delete and crash/retry outcomes. The spawned tests assert process status and log presence, never the release state or request. Each spawn seeds a new in-memory database from the original unreleased rows, so the rerun cannot observe the first process's committed release. The post-commit-500 case does not assert the first process's result either.

Consequence: no test catches a missing teardown release or proves same-ref recovery across processes. I removed only the final hosting_network_key/release block in an isolated temporary copy of the real worker script and ran a temporary copy of the existing test file pointing to that worker and the original preload. All six tests still passed, including the release/recovery cases. Criterion 6's integration behavior is therefore unprotected.

Repair: use the existing spawn/preload boundary to capture release attempts and resulting rows, carry committed state into the next invocation, and assert the required state after each success, failure and crash. Removing the release must make the confirmed-delete test fail. Persisted released state must be present before the same-ref rerun. No new runner is needed.

Evidence, both read back with akrogon log:

`check review-b-c6-teardown: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-review-b-c6-teardown-1792438216004-3585775.log`

`check review-b-teardown-release-break-corrected: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-review-b-teardown-release-break-corrected-1792438183339-3576859.log`

Both outputs: 6 pass, 0 fail. The earlier review-b-teardown-release-break diagnostic had incorrect temporary import/path rewriting and is discarded as invalid evidence. The corrected run used absolute original imports/preload and changed only the worker's release behavior. Temporary copies were deleted.

### F4 — Required live and deliberate-break proof is missing

Location: missing implementation/report.md and saved implementation/check-live-ledger*.log.

Source: the implementation-to-review handoff on the reviewed head. The two saved live-ledger logs both contain 0 pass, 5 skip, 0 fail. Neither proves a D1 criterion. The artifact directory contains no c7 import/list record or deliberate-break record, and there is no implementation report mapping criteria to commands, revisions, results, created IDs and cleanup.

Consequence: criteria 1, 2, 2a, 3, 6-release, 7, 8's required deliberate breaks and 9 are not proven. Offline tests and the green cheap receipt cannot replace those named live outcomes. The actual sheet was imported only into an in-memory database by B for F1, which does not prove criterion 7's permanent import.

Repair: supply implementation/report.md with current, non-skipped proofs through the planned commands, plus all three required deliberate-break failures, the permanent import and list evidence, grant references, created IDs and authenticated cleanup. First fix F2 and F5 so the live proof runs within the existing bounds and actually selects its test. Do not blindly repeat the one permanent write if it already happened. Recover its existing evidence first and establish the database state before any authorized remaining step.

Evidence read back with akrogon log:

`check review-b-proof-inventory: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-review-b-proof-inventory-1792438102124-3566987.log`

`implementation/check-live-ledger-1792437815347-3522607.log` and `implementation/check-live-ledger2-1792437819835-3523419.log`: both read through akrogon log, both show all five live cases skipped. Their original exit-status receipts are not present in a report, so their zero-failure summaries are not treated as passing proof.

### F5 — Criterion 3's planned filter selects no test

Location: plan.md, criterion 3 command `-t "bound params"`; live.test.ts's title is `bound parameters: a 30-site batch exceeds 100 total while each statement stays under (c3)`.

Source: the exact planned criterion 3 test filter. With dummy nonempty ledger env, Bun exits 1: `regex "bound params" matched 0 tests`. No live requests or fixtures occur because no test is selected.

Consequence: even supplying the real env cannot make the planned command prove the bound-parameter outcome. This is a proof-command correction for A under the plan.synthesis equivalence rule, not a product fix or an acceptance change.

Repair: record a correction that selects the existing criterion 3 test without changing its assertions, fixture scope or required result, and run the corrected command on the current code after F2. Keep the rejected command and error in the correction record.

Evidence:

`check review-b-bound-filter: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-review-b-bound-filter-1792438253952-3595453.log`

## Verification

akrogon verify exited 0 and reused receipt `9fe9c718-4b64-4fb7-8371-18aa8e6d39a6`, tree `9df109de956d1708bca3ea8c7c82629724990d64`. The configured cheap check is passing. No full merge check was run by B.

Dependency setup was run under the configured install lock before dependency-using diagnostics. Current unchanged-head checks, read back with akrogon log:

- `check review-b-c4-init: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-review-b-c4-init-1792438214410-3585777.log` — 31 pass, including producer-to-reader.
- `check review-b-c6-teardown: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-review-b-c6-teardown-1792438216004-3585775.log` — 6 pass, qualified by F3.
- `check review-b-ledger-offline: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-review-b-ledger-offline-1792438213895-3585776.log` — 7 pass, qualified by F1.

F1 and F5's red diagnostics have causes in this leaf's implementation/plan, so the unrelated-red retry/known-red rule does not apply. No product process was stopped. No env file was opened, printed or edited.

## Documentation and scope

The changed documented behavior is the shared D1 allocation path, recorded network key and manual import/list/release flow. Reviewed the changed init route and runbook against the consumers, including the unchanged teardown instructions. No AREA.md changed. The CSV parser is byte-identical to the prior parser at its new path, with the old path re-exporting it. The added optional ledger field keeps existing-ledger handling intact. The deferred-domain schema relaxation allows the named deferred-domain scenario to reach init's existing rejection.

The additional caller-test changes inject the new ledger dependency without changing their assertions. No lesson removal is present. No additional Nit or operator-only action is asserted by this review. Existing grants cover the intended proofs after the fixture-lifecycle repair.

## Test-Change judgments

Applied the installed akrogon src/test-files.ts path rule. The trailers in main..HEAD are listed verbatim below.

- 0776a845a: accepted source is the brief's replacement of pool-local allocation by the shared ledger and criteria 4/5. Prior hosting expectations are replaced for that behavior, while non-hosting assertions remain.
- a9394c1f1: the brief's active-status enable rule supports changing the offline fixture status to active and adding the inactive case.
- 49ac25ac9, 3043a8774, 11e960306: injecting the new HostingLedger into existing fresh-init callers follows the brief's offline-consumer requirement and the changed runInit contract. Their existing behavior assertions stay. The later individual trailers clarify the earlier batch citation.
- 5d5592b36, bbccdc982, 72cb948bf: dummy credentials and the list-by-name preload response follow production's real name-resolution call. These changes do not excuse the missing release assertions identified in F3. bbccdc982's vague trailer is clarified by the path-specific trailers and actual diff, not treated as a separate behavioral source.
- 95128d894: the 30-account live proof explains the larger timeout. It changes no assertion. The naming change does not resolve the fixture-count/lifetime problem in F2. Actual live proof remains missing under F4.

No removed existing assertion or fixture expectation lacks a substantive brief source. Passing tests do not discharge F1 or F3, whose named outcomes they fail to catch.

### Recorded trailers


```text
72cb948bf
Test-Change: .claude/skills/admin-satellite-network-decommission/test/delete-worker-hosting.test.ts adds TAMDOMA_LEDGER_* dummy env to the spawned worker and asserts the release contract; new red-first criterion file
Test-Change: .claude/skills/arch-plan-satellite-network/test/init-preload.ts adds the GET /d1/database?name= stub and seeds the mocked ledger; new file for the spawned CLI path

11e960306
Test-Change: .claude/skills/admin-satellite-network-decommission/test/fixtures/peer-skill-mocks/cf-workers-delete-mock.ts adds optional hosting_network_key to the handoff contract mirror; no behavior removed
Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts injects a seeded memoryHostingLedger dep into runInit calls; no expectation changed
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts injects a seeded memoryHostingLedger dep into runInit calls; no expectation changed
Test-Change: .claude/skills/arch-discover-providers/test/pool-parity.test.ts injects a seeded memoryHostingLedger dep into runInit calls; no expectation changed
Test-Change: .claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts injects a seeded memoryHostingLedger dep into runInit calls; no expectation changed
Test-Change: .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts injects a seeded memoryHostingLedger dep into runInit calls; no expectation changed
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts injects a seeded memoryHostingLedger dep into runInit calls; no expectation changed
Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts seeds a memory ledger in the spawned runner and passes it to runInit; no expectation changed
Test-Change: .claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts injects a seeded memoryHostingLedger dep into runInit calls; no expectation changed
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts execNetworkInit seeds accounts from the config pool and passes the injected ledger dep; no expectation changed

95128d894
Test-Change: .claude/skills/_shared/libraries/hosting-ledger/live.test.ts adds a 30000ms timeout to the bound-parameters test; no expectation changed

2ad5b3f52

3043a8774
Test-Change: .claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts, .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts, .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts, .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts, .claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts, .claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts, .claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts, .claude/skills/arch-discover-providers/test/pool-parity.test.ts — each only injects a memory hosting ledger (seeded from the config's cf_hosting_pool labels and env names plus enough enabled accounts for the site count, with a stable networkKey) into fresh-path runInit calls; no expectation changed

49ac25ac9
Test-Change: .claude/skills/arch-plan-satellite-network/test/init.test.ts deps injection fixes only; no expectation changed

bbccdc982
Test-Change: mirrored upstream preload/env fix (list-databases stub + TAMDOMA_LEDGER_* in spawned worker env)

5d5592b36
Test-Change: .claude/skills/admin-satellite-network-decommission/test/delete-worker-preload.ts added the list-by-name response and node:fs/promises crash hook wiring already present; .claude/skills/admin-satellite-network-decommission/test/delete-worker-hosting.test.ts adds TAMDOMA_LEDGER_* to the spawned env; no existing expectation changed

52b63fde8

a9394c1f1
Test-Change: .claude/skills/_shared/libraries/hosting-ledger/offline.test.ts the shared fixture marks the second account active so enabledAccounts stays 2 per the brief line 'enabled 1 for active and 0 otherwise'; one case added covering the inactive-status disabled account

882caeb4f

0776a845a
Test-Change: .claude/skills/arch-plan-satellite-network/test/init.test.ts hosting tests rewritten from local-pool to ledger selection; new criteria 4/5 cases added; no existing expectation changed outside the hosting block

```

## 2026-10-19 check.repair

Starting head: 72cb948bf31215c332a025590db903a2662a248a. Read both initial reviews. References below use A/Fn or B/Fn to distinguish the two lists.

Repair split: B/F1 (import idempotence), A/F3 (DELETE retries), and the duplicate A/F1 + B/F2 (fixture lifecycle) are repaired by B. The missing criterion cases/captures and proof-command correction go to A below. No locked decision or live authorization is widened.

### Grant comparison before the live proof

The planned criterion-8 suites command will use readiness.yaml grants[0]: TAMDOMA_LEDGER_D1_TOKEN in the ledger-only TAMDOMA_LEDGER_CF_ACCOUNT_ID account, create/schema/query/delete only on this run's disposable probe databases. The repaired file creates three databases, shares the imported one for criteria 1/2/6, and confirms DELETE + GET 404/7404 + list-by-name absence before opening another. Only one is alive at a time. Created IDs/results will be appended from the kept log. No permanent database mutation is planned in this pass. A's review reports that the permanent criterion-7 import already happened, so it must not be repeated merely to recover its missing record.

### Handed to A

- B/F3: criterion 6 lacks release-state assertions and cross-process committed-state capture. Existing delete-worker-hosting.test.ts and delete-worker-preload.ts can run the cases. This is a missing proof case/capture and correction of test expectations, reserved for A. Preserve B's separate transient-DELETE regression test.
- A/F2 and the remaining part of B/F4: criterion 8 lacks the three deliberate-break captures, criterion 7 lacks its preserved permanent-import/list record, and implementation/report.md is absent. Existing Bun tests, CLI and run-check are sufficient. Recover the already executed permanent import's evidence instead of repeating it. B will provide the current green suite evidence for its repairs here.
- B/F5: criterion 3's `-t "bound params"` command selects zero tests. This requires A's proof-command correction and equivalence record. The full planned suite still selects that test, so B can verify the product through that unchanged command without editing plan.md or the test title.

### Repaired findings and commits

- B/F1: reproduction `d1a0c2caa`, product fix `fe83d2000`. The new offline regression compares complete account and assignment rows across identical imports and fails on changed observed_at before the fix. The library now updates existing accounts only when the imported env names or enabled state change. Existing label conflict and one-way disable behavior remain. Before: `check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-repair-b-f1-red-1792438396166-3605478.log`. After: `check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-repair-b-f1-green-1792438404887-3606031.log` (8 pass).
- A/F3: reproduction/preload `9373b70e4`, product fix `6219b5ece`. The regression sends two transient Worker DELETE 500 responses before success and fails with the reviewed retry budget of 1. Production retries are restored to 5. The existing fetch preload supplies Retry-After: 0 to exercise actual retries quickly, including the persistent-failure case, without changing the product's backoff configuration or existing assertions. Before: `check repair-b-a-f3-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-repair-b-a-f3-red-1792438428565-3607593.log`. After: `check repair-b-a-f3-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-repair-b-a-f3-green-1792438432667-3607929.log` (7 pass).
- A/F1 + B/F2: fixture repair `57b06cb64`. Before, the source had five independent creates and only end-of-file cleanup (initial reviews and repair-b-context log). After, import/assign/release share one database and run before the two independent fixtures. Opening a new fixture first confirms the previous one's deletion and absence. afterAll cleans the final database, including on test failure. A failed cleanup prevents the next create, so no other database can be stranded behind it. The original five behavior cases and their assertions are preserved. The added list read-back and structured UUID/name output make the grant's cleanup evidence reviewable. This is correction of existing fixture setup/cleanup, not new proof machinery. The planned suite below proves three creates with interleaved authenticated cleanup.

The two reproduction cases above are the only new tests written by B. Each bug has its own reproduction and product commit. Fixture correction is separate. All changed old test files have a path-specific Test-Change trailer citing the finding/source.

### Current planned proof and cleanup

Final repaired head: 57b06cb64d46362cafc94e49246cb99cf9d17175.

Ran the exact criterion-8 suites command from plan.md, with the framework env file passed to Bun inside run-check:

`akrogon run-check --name repair-b-suites -- sh -c 'bun run test:satellite-network-plan && bun run test:satellite-fixture-network && bun run test:satellite-network-decommission && bun run test:cf-domain-purchase && bun run test:cf-pages-deploy && bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env test ./.claude/skills/_shared/libraries/hosting-ledger/'`

`check repair-b-suites: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-repair-b-suites-1792438560765-3611164.log`

Read the kept log through akrogon log. Results: network plan 174 pass, fixture network contract/boundary proofs pass, decommission 18 pass, purchase fixtures and 32 unit tests pass, deploy 157 pass, hosting ledger 13 pass (5 live + 8 offline), zero failures. Existing planned cases, whose assertions B did not write, pass on the repaired head. The network-plan suite includes current init/producer-reader cases after the library change. The full live file selects the 30-site bound-parameter case despite the separate broken filter in B/F5.

Grant grants[0], same ledger-only account and TAMDOMA_LEDGER_D1_TOKEN identity as recorded above. Created and authenticated-absent in this exact order:

| Database UUID | Name | Cleanup evidence |
|---|---|---|
| 48ee95d1-f4d5-4864-93f3-f3445e4a6563 | probe-20261019-ledger-e201 | GET 404/7404, listMatches 0 before next create |
| e083cc7a-5868-47e3-9dc5-f79e4964ef03 | probe-20261019-ledger-9a3d | GET 404/7404, listMatches 0 before next create |
| 247d9c1d-0e52-4ca9-8dad-232897100643 | probe-20261019-ledger-deb9 | GET 404/7404, listMatches 0 in afterAll |

Maximum simultaneous disposable databases: 1. Total: 3. Retained fixtures: none. Permanent database writes by B: none. The green live run resolves the missing green D1 evidence portion of B/F4. It does not resolve A's remaining deliberate-break/permanent-import captures or the ineffective teardown assertions in B/F3.

akrogon verify exited 0 on the committed final repaired head:

`verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-cheap-1792438564853-3617929.log`

`verify leaf 57b06cb64d46362cafc94e49246cb99cf9d17175: green`

No merge_checks ran. Red reproduction results are caused by the repaired defects, not unrelated failures. The initial diagnostic read used a nonexistent cf-workers-deploy/transport.ts path; the actual retry implementation was then read from cf-workers-deploy/index.ts. That read error was not a test result. All cited proof logs were read back with akrogon log. There are no operator actions and no new reusable Nits held by B. Remaining items are the Handed to A list above, so this pass requests check.fix.

## 2026-10-19 re-check after check.fix

Prior reviewed base: d73b7ba26c0288e1c79f7035f7e7ae7584728de1.
Prior reviewed head: 72cb948bf31215c332a025590db903a2662a248a.
B repair handoff: 57b06cb64d46362cafc94e49246cb99cf9d17175.
Current base: d73b7ba26c0288e1c79f7035f7e7ae7584728de1.
Reviewed head: 5dd7812d738cbc81619b7b4ee1a527f4c431795c.
Verdict: ready.

Read the current skill and references, brief, design, plan including its correction note, implementation report and previous B review. Inspected only the repair range from the prior reviewed head. The report records a fetch with no rebase; I independently ran the required range-diff. All twelve original implementation commits are identical, followed by the five B repair commits and A's one test repair commit. No default-branch commits or conflict resolutions enter the repair range.

`check recheck-b-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-recheck-b-range-1792439165945-3661875.log`

Read that log back with akrogon log. The worktree is clean. No code or test was edited or committed during this re-check.

### Findings resolved

- B/F1: the import fix and its fail-before/pass-after regression are unchanged from B's repair. Existing account rows remain unchanged on identical import. The current live restore run also passes the original import case.
- A/F1 + B/F2: the shared fixture lifecycle is unchanged from B's verified repair. A's green full-file run creates three databases in sequence and confirms UUID and name absence before each next creation. A's intentionally red runs also record authenticated cleanup, providing failure-path evidence. No fixture is reported retained.
- B/F3: commit 5dd7812d7 persists assignment release state after mutation, before the simulated 500, and reloads it into the next spawned invocation. Tests now assert committed release/ref, failed-delete non-release, crash-before-log non-release, and absence of ledger calls without a network key. Removing the release block produces three failures on the release-state assertions. Restoring it yields seven passes with 27 assertions. B's transient-DELETE regression is preserved.
- A/F2 + B/F4: implementation/report.md now maps outcomes to the green suite, corrected case, deliberate-break and permanent read-back evidence. The valid guard break fails at the disjoint-network row-count assertion, the index break fails because the duplicate INSERT succeeds, and the ordering break fails because unpinned allocation takes KA. The syntax-error guard experiment is explicitly superseded and is not accepted as proof. Current permanent read-backs show 19 enabled accounts and eight legacy networks of ten rows each, supporting the recorded original import result without repeating the permanent write. The earlier skipped logs are explicitly superseded.
- B/F5: accept the filter correction from `bound params` to `bound parameters`. The old command/error, corrected invocation, reason and same-file/same-case/assertion/fixture comparison are recorded in plan.md and referenced in the report. No product invocation, acceptance result, live target or authorization changes. The corrected command runs the original c3 case with its three assertions and passes. The full-file command independently selects that same case. Existing deliberate-break proofs remain red after the repair.
- A/F3: production Worker DELETE retries remain restored to 5, with B's committed fail-before/pass-after regression and current green teardown run.

No additional blocking finding or Nit is introduced by the repair. No reusable Nit is held by B. A's initial nonblocking observations are not adopted as additional acceptance criteria.

### Evidence inspected

Each kept log below was read back with akrogon log. These results run the repaired tests/helpers as currently committed. No later code/helper change follows their recorded green runs. The prior full planned suite remains valid for unchanged cases; A's current run covers every changed teardown case and the current live-file run covers the restored D1 implementation.

- `check fix-teardown-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-fix-teardown-break-1792438934695-3640751.log` — release removed, three state assertions fail.
- `check fix-teardown-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-fix-teardown-green-1792438937161-3641019.log` — restored, 7 pass, 27 assertions.
- `check fix-break-guard2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-fix-break-guard2-1792438970756-3642281.log` — c2 race assertion fails.
- `check fix-break-index: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-fix-break-index-1792438980230-3642646.log` — c2 direct-duplicate assertion fails.
- `check fix-break-order: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-fix-break-order-1792438997647-3643417.log` — c2a fails on the expected account collision.
- `check fix-break-restore: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-fix-break-restore-1792439026203-3644150.log` — 5 live cases pass, 48 assertions, three authenticated absence records.
- `check fix-c3-corrected: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-fix-c3-corrected-1792439055570-3646041.log` — c3 passes, 3 assertions, authenticated cleanup.
- `check fix-c7-list: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-fix-c7-list-1792439030669-3644837.log` — 19 accounts with enabled status, score and legacy network names.
- `check fix-c7-counts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-fix-c7-counts-1792439032147-3644969.log` — 19 enabled accounts, 80 legacy rows, 8 networks.

akrogon verify exited 0 and reused current receipt `5bac49e2-c6a3-48f9-8275-cd486806e459`, tree `d8c01b9386baaed814a38c1a6c8174972ea41c72`. Its kept cheap log is implementation/check-cheap-1792439120578-3648024.log, read back. Existing sufficient evidence was reused, so no live operations, new fixtures, test reruns or merge_checks were needed in this re-check. No operator action remains open.

### Repair Test-Change trailers

All six repair trailers are substantively justified. The idempotence and DELETE cases reproduce B/F1 and A/F3. The live-file change preserves existing behavior assertions while repairing the grant-bound fixture lifecycle. A's two trailers cite criterion 6's release outcomes and B/F3, and the diff adds the previously absent observations without deleting prior status assertions. No tests are skipped, disabled or narrowed by the repair.

```text
d1a0c2caa
Test-Change: .claude/skills/_shared/libraries/hosting-ledger/offline.test.ts B F1: repeated import-sheet of the operator accounts.csv changes observed_at despite criterion 1 requiring unchanged stored rows
9373b70e4
Test-Change: .claude/skills/admin-satellite-network-decommission/test/delete-worker-hosting.test.ts A F3: production Worker DELETE must recover after transient 5xx responses as before this leaf
Test-Change: .claude/skills/admin-satellite-network-decommission/test/delete-worker-preload.ts A F3: script two transient DELETE failures with Retry-After zero to reproduce the narrowed retry budget without waiting
57b06cb64
Test-Change: .claude/skills/_shared/libraries/hosting-ledger/live.test.ts A F1 and B F2: share the imported database across criteria 1, 2 and 6, confirm deletion and name absence before the next fixture, preserve existing behavior assertions
5dd7812d7
Test-Change: .claude/skills/admin-satellite-network-decommission/test/delete-worker-hosting.test.ts adds release-state and call assertions per B F3 (criterion 6's confirmed-delete releases, failed delete does not, crash and 500 recoveries carry committed state across processes); existing status expectations kept
Test-Change: .claude/skills/admin-satellite-network-decommission/test/delete-worker-preload.ts adds LEDGER_STATE persistence and LEDGER_CALLS logging per B F3; seeding path unchanged
```

No documented behavior changed beyond restoring the promised idempotence and existing DELETE retry behavior. Reopened the init route, runbook and teardown entrypoint documentation. No AREA.md or lesson file changed in the repair. All earlier Fixes are resolved. Request merge with verdict ready.

## 2026-10-19 merge attempt: red full verification

Attempt: 62a26863-20fb-4d3f-90f6-0eed430d1c4d.
Rejected run: f8cd70b7-a3aa-4b65-9f9b-155b57d252b0.
Rebase target/base: d73b7ba26c0288e1c79f7035f7e7ae7584728de1.
Recorded top and tested head: 5dd7812d738cbc81619b7b4ee1a527f4c431795c.
Worktree HEAD is still that top and is clean. No rebase, fetch, code edit, commit or push was performed by B in this merge pass.

The command's land run executed `akrogon verify --attempt 62a26863-20fb-4d3f-90f6-0eed430d1c4d` and returned the attempt with wake=red. The configured merge command, exactly as configured, is:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

It failed in `hooks:selftest`, invoked by framework:verify:fast within framework:verify. The exact package command is:

```sh
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests
```

Kept failing log: implementation/check-verify-1792439309454-3664644.log. Read it through akrogon log and inspected both failing tests, their real callers and the leaf diff. Result: 4366 pass, 2 fail, exit 1. The full merge check reaches tests outside the prior cheap receipt and selected planned suites.

### F6 — Replay planner's fresh init caller lacks the offline ledger

Source: `.claude/hooks/tests/satellite-live-replay-cases.test.ts:118` invokes the real replay driver with `--print-plan --evidence-dir <scratch>/evidence`. `.claude/workflow/scripts/run-satellite-live-replay.ts:1088` still spawns the init CLI with no ledger preload or injected offline client. This leaf changed fresh init to require the shared hosting ledger.

Observed failure:

```text
(fail) print-plan builds the recorded research inputs before planning
foundation-init failed (exit 1): HALT: INIT_HOSTING_LEDGER_ENV: TAMDOMA_LEDGER_CF_ACCOUNT_ID
```

The failing init arguments are the existing replay driver's `--config <scratch>/consumer/.spec/workspaces/seo/satellite-network/fixture-network-2026-q1/satellite-network-config.json --control-root <scratch>/consumer/.spec/workspaces/seo/satellite-network/fixture-network-2026-q1 --artifact-root <scratch>/consumer/seo/satellite-network/fixture-network-2026-q1 --handoff-network-id fixture-network-2026-q1 --now 2026-05-10T00:00:00.000Z`. The retained log preserves their concrete paths and stack through runInit, printPlan and main.

Consequence: the existing print-plan flow cannot build its recorded research inputs after this leaf. This is missed offline caller wiring, not an operator credential blocker. Supplying real ledger credentials to the offline check would introduce a live allocation rather than repair the caller. A must wire this existing replay path to the intended offline ledger boundary while preserving the test's result and the driver's live behavior.

### F7 — New delete-worker handoff reads are undeclared

Source: the full runner-input contract scan reads the changed production run-delete-worker.ts and compares its handoff reads to the owning skill's declared inputs. This leaf added cf_account_id and hosting_network_key reads without the corresponding declaration.

Observed failure:

```text
(fail) input-manifest-vocabulary > live runner scripts carry no unlisted undeclared input reads
New runner input reads undeclared by the owning skill manifest:
.claude/skills/admin-satellite-network-decommission/scripts/run-delete-worker.ts:cf_account_id
.claude/skills/admin-satellite-network-decommission/scripts/run-delete-worker.ts:hosting_network_key
```

Consequence: the new runtime handoff contract and its declarations disagree, and the required merge check fails. Repair the actual declaration/contract. Keep the existing scan assertion, without adding these inputs to its known-defect list.

### Disposition

Both failures have direct causes in this leaf. The unrelated-red retry/known-red exception does not apply, and an unchanged rerun is not needed to identify either defect. F6 requires caller/runtime integration beyond merge's mechanical repair allowance, so B makes no partial merge repair and sends both related integration failures to A through check.fix.

A's repair report must carry this rejected command, arguments, failing output, base and head, plus the rerun command/arguments, repaired base/head and green result. Preserve these real reproductions rather than correcting their expectations. Re-run the configured full merge command after the repairs as required for a check.fix pass following red merge verification. The original red full-check log above is the rejected-head evidence.

No merge gate or push was attempted. No external operations or fixtures were created by B in this pass. Request check.fix with the recorded attempt.

## 2026-10-19 check.fix (slot A): F6/F7 repair

Base d73b7ba26c0288e1c79f7035f7e7ae7584728de1. Rejected head 5dd7812d738cbc81619b7b4ee1a527f4c431795c (B merge attempt 62a26863-20fb-4d3f-90f6-0eed430d1c4d, rejected run f8cd70b7-a3aa-4b65-9f9b-155b57d252b0, kept failing log implementation/check-verify-1792439309454-3664644.log: 4366 pass / 2 fail).

Rejected command, as configured:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

### F6 repair — replay init spawns carry the offline ledger

`lib/satellite-replay-consumer.ts` exports `offlineLedgerInitSpawn(consumerRoot, configPath)`: returns `--preload <consumer>/.claude/skills/arch-plan-satellite-network/test/init-preload.ts` plus env `HOSTING_LEDGER_SEED` (the config's `cf_hosting_pool` mirrored to ledger seeds, padded with synthetic accounts when the pool is short of `sites.length`) and `HOSTING_LEDGER_ORIGIN=https://replay.local/replay/consumer`. All three foundation-init callers route through it: `run-satellite-live-replay.runInit` (spawnBun/runBun gained an `extraEnv` argument), `run-satellite-update-replay.runInit` (spawnBun/runBun/runScript gained extraArgv/extraEnv), `run-satellite-cadence-capture`'s foundation-init branch (runScript gained the same). `init-preload.ts` `SeedAccount` gained optional `account_id_env`/`api_token_env` so the seeded ledger mirrors the fixture pool's recorded env names and the published config hash still matches the recorded fixtures. Driver live behavior unchanged: the preload only intercepts `createHostingLedger`.

Commits: db5f4856e (initial wiring + SKILL.md inputs), dc1cf33d5 (two-segment origin so `networkKeyForOrigin` derives `replay/consumer`), f778e6c31 (shared helper across the three drivers).

Proofs: `check fix-f6-print-plan3` (2/2 print-plan tests, exit 0); `check fix-f6-print-plan4` (full satellite-live-replay-cases file, 7/7, exit 0).

### F7 repair — new handoff inputs declared

`admin-satellite-network-decommission/SKILL.md` frontmatter gained `inputs.optional` entries `cf_account_id` (string; resolved account id from the site's deploy log, scopes the release ref) and `hosting_network_key` (string; `<owner/repo>/<network_id>`, gates the release UPDATE). The live-runner audit now finds no unlisted undeclared reads; `KNOWN_RUNNER_KEY_DEFECTS` untouched and still covers the pre-existing keys only.

Commit: db5f4856e (same commit as the first F6 wiring).

Proofs: `check fix-f7-manifest` (targeted audit test, 1/1, exit 0); `check fix-f7-schema-full` (full validate-handoff-schema file, 287/287, exit 0).

Repaired head after both fixes: f778e6c3189bfb33a0a9514be8c9f1537e9910d0.

Merge command rerun on repaired head: same configured command above, `check verify: 0` (kept log implementation/check-verify-1792440177358-3742824.log, exit 0). Request merge.

## 2026-10-19 B re-check after merge-red repairs

Verdict: ready.
Prior reviewed/rejected head: 5dd7812d738cbc81619b7b4ee1a527f4c431795c.
Prior and current base: d73b7ba26c0288e1c79f7035f7e7ae7584728de1.
Reviewed repaired head: f778e6c319d30441fdb00b667ba7d7692019b8e9.

Read the current skill/references, brief, design, plan/correction note, implementation report and A's F6/F7 repair entry above. Reviewed only 5dd7812d7..HEAD. The independent range-diff preserves all eighteen earlier commits and adds db5f4856e, dc1cf33d5 and f778e6c31, with no changed earlier commit or default-branch contribution. Worktree clean. No code or tests were edited or committed in this re-check.

`check recheck2-b-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-recheck2-b-range-1792440313515-3973350.log`

### F6 resolved

The shared offlineLedgerInitSpawn helper mirrors the fixture config's account labels, IDs and env names into the existing init preload. It supplies a two-segment fixture origin and synthetic ledger accounts when the fixture's pool is shorter than its site count. The real init CLI still performs initialization and publishes the assigned config. The repair wires the shared helper into the live replay, update replay and cadence capture init callers, rather than fixing only the print-plan call. Added spawn env/argv plumbing preserves existing process env and trap-preload handling for other script/session spawns. The init preload's optional env-name fields preserve the fixture pool's existing credential names instead of changing them during publication.

The previously failing print-plan test is unchanged, so the rejected-head full verification is its real fail-before reproduction. The current full-file run passes all seven cases, and the full configured merge-command rerun passes that exact test again. No assertion was weakened, skipped or replaced. Earlier idempotence, allocation and teardown fixes are unchanged.

### F7 resolved

The decommission skill's frontmatter now declares cf_account_id and hosting_network_key with their actual handoff meanings. The runner-input audit and its known-defect set are unchanged. The targeted audit passes, all 287 handoff-schema tests pass, and the same audit passes inside the full verification rerun. This repairs the declaration rather than suppressing the scan.

### Rejected-command and repaired-command evidence

The rejected merge run remains f8cd70b7-a3aa-4b65-9f9b-155b57d252b0, base d73b7ba26c0288e1c79f7035f7e7ae7584728de1, head 5dd7812d738cbc81619b7b4ee1a527f4c431795c, log implementation/check-verify-1792439309454-3664644.log. Its two failed test names, actual failing output and exact configured command/arguments are preserved in the preceding merge entry. I re-read that log's failures. They reproduce the two repaired product/integration defects on the rejected head.

A recorded the repair command and result in the dated check.fix entry of this review file rather than adding it to implementation/report.md. The required evidence is preserved in the leaf and identifiable, so this placement is not a correctness or verification gap. The full repaired SHA in that A entry has a transcription error after its unambiguous f778e6c31 prefix. The actual SHA above is resolved directly from git and is the reviewed tree. No report-only wording correction is required to establish the proven result.

The configured command is identical before and after repair, including the install lock, own-modules guard and `bun run framework:verify`. This is a product repair, not a proof-command substitution. Current evidence, read back with akrogon log:

- `check fix-f6-print-plan4: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-fix-f6-print-plan4-1792439850881-3740562.log` — 7 pass, 0 fail, including the original print-plan reproduction.
- `check fix-f7-schema-full: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-fix-f7-schema-full-1792439854098-3741236.log` — 287 pass, 0 fail.
- `check verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hosting-inventory/hosting-inventory/implementation/check-verify-1792440177358-3742824.log` — full configured merge command on the repaired code, including both original failure names now passing, 4368 hook tests and 0 hook failures, followed by the remaining framework suites with a green result. This run follows the last repair commit, including the shared-helper extraction, so it covers the latest helper/fixture inputs.

akrogon verify in this review exited 0 and reused current receipt 01616479-ff6c-42d2-91a2-d62aa3b48242, tree 1ebdac758729cbf15a6fe353522030180315ac42. Read back its kept cheap log, implementation/check-cheap-1792440218606-3961382.log. Existing current proof was sufficient, so no redundant test or external live run was launched by B.

### Trailer and scope judgment

The only new Test-Change trailer is in db5f4856e:

```text
Test-Change: .claude/skills/arch-plan-satellite-network/test/init-preload.ts gains optional account_id_env/api_token_env seed fields so a config pool's recorded env names survive the published config hash; default derivation unchanged
```

Accepted against F6's real replay fixture and the brief's offline-ledger caller contract. The defaults and prior assertions remain. The other repaired files are runtime/helper code and skill declarations, not existing test paths requiring trailers. No tests, runner scope or checks configuration were narrowed. No AREA.md or lesson file changed. The added input declarations document the existing delete handoff behavior. No additional product behavior is introduced beyond restoring the existing replay paths.

No remaining Fix, operator action or reusable Nit is held by B. Prior F1-F5 remain resolved, and F6/F7 are now resolved. Request merge with verdict ready.
