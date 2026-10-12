# Slot B review: formspark-integration

Date: 2026-10-10
Base: `abf845de2f4d988dc01f82e38271a272b65eabd3`
Reviewed head: `1f3b3a183219b1b47363771cba83544ca17c9812`
Verdict: **fix**

Initial blind review. Read plan, design, brief, readiness grant, implementation report, integration contracts and the complete new integration and tests. Debate is disabled, so positions-B/rebuttal-B are absent as expected. No peer review was read. No code changed or committed.

## Fixes

### F1: Pagination sends the wrong provider parameter

Location: `integrations/formspark/client.ts:127`, `integrations/tests/formspark-client.test.ts:225`.

Source: the live Formspark list endpoints. The [OpenAPI document](https://api.formspark.io/public/v1/openapi.json), fetched during review, declares `limit` and `startingAfter` for both GET /workspaces and GET /forms, with workspaceId additionally required for forms. The [pagination documentation](https://documentation.formspark.io/api/pagination.html) explicitly requires returning nextCursor as startingAfter.

Trace: doctor and provision call createClient().listAll('/workspaces'); form counts call listAll('/forms?workspaceId=...'). When hasMore is true, listAll sends `cursor=<nextCursor>` instead of startingAfter. That request cannot advance using the documented contract. A provider ignoring the extra parameter returns page one repeatedly, growing the collection and issuing requests until failure. A rejecting provider fails the run instead. Neither completes pagination.

Consequence today: any account with a multi-page workspace listing cannot finish doctor or provision. The form-count path also cannot complete a multi-page listing. This violates plan D9 and doctor criterion 1's requirement to list every visible workspace. This is a contract defect even though the current proof account fits on one page.

Verification: ran the real client against a fetch stub implementing the live OpenAPI query contract, returning page one until startingAfter is present. Observed requests `?limit=100`, `?limit=100&cursor=page-2`, `?limit=100&cursor=page-2`. The bounded proof stopped at request three with `proof stops repeated first page`. No live resources were created. The provider document establishes the source, and the stub demonstrates the consequence.

Repair: send startingAfter. Correct the existing pagination test's stub and assertion, which currently both expect cursor and therefore agree with the defect. Cited source authorizing that expectation change: the live OpenAPI and pagination docs above. Verify that two pages finish in exactly two requests while retaining the workspaceId filter.

### F2: Doctor reports ready and a false zero count after form-list failure

Location: `integrations/formspark/commands/doctor.ts:180-201`.

Source: an operator runs `bun run integration formspark doctor` against a paid workspace when GET /forms fails. Formspark's live OpenAPI documents 403, 429 and 500 responses for the endpoint. For example, exhausted 500 retries reach this catch through createClient().listAll.

Trace: the catch adds forms-check-failed but leaves formCount at its initial zero. The workspace step's ok checks only plan and quota. The final ok checks steps, so every step can remain true despite the failed count.

Consequence today: doctor returns `ok:true`, `status:ready`, workspace.formCount=0 and the CLI exits 0 while a required diagnostic failed. The operator sees a fabricated count and a successful status. This violates criterion 1's form-count diagnostic and the integration's diagnostic result contract.

Verification: ran the real doctor and client with successful /me and /workspaces responses and three GET /forms responses of 500/internal_error. Observed two retry warnings, then forms-check-failed alongside `ok:true`, `status:ready`, every step ok:true and workspace.formCount:0. The runner at integrations/_runner.ts:207 exits nonzero only when result.ok is false, confirming the exit-0 consequence.

Repair: make failed form counting fail the diagnostic and represent the unavailable count without asserting zero. Add a regression at the doctor boundary with exhausted provider failures, asserting action-needed and the absence of a claimed zero count. The current nine doctor tests do not cover form-list failure.

## Verification and scope

- `bun test ./integrations/tests/formspark-client.test.ts ./integrations/tests/formspark-doctor.test.ts`: exit 0, 22 pass, 0 fail, 96 assertions. Rerun for F1/F2 concerns. Passing tests confirm the existing coverage misses both defects.
- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`: exit 0, no dependency changes. Executed before dependency-using review proofs.
- Configured `checks.selftest` was missing from the implementation report. Ran its exact configured command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:selftest'`. Exit 0, 3491 pass, 0 fail, 22934 assertions across 232 files, 221.43 seconds.
- Reused unchanged-head report evidence for integration suite (404 pass), integrations:verify, hooks:parity (23 pass), contracts:verify and hooks:typecheck. No cause requires repeating those successful commands. Configured test_changed adds only the base-presence assertion to the already proven parity/contracts commands, and akrogon config supplies the nonempty base above.
- Accepted the recorded real doctor, create/rerun, ready/pending, thrown-error and result-contract proofs and authenticated cleanup evidence for ov1MLpZJ7 (DELETE then GET 404 and restored count). No grant mutations were performed during review. Retained fixtures remain operator-owned, separately from deleted leaf-created fixtures.
- No existing documented behavior changed. Read the unchanged integration-contract.md and add-integration.md, plus the new Formspark README. No AREA.md is in the diff, so no changed-area path listing is required.
- No operator actions and no Nits. Read-back fields absent from a handcrafted response alone do not establish a reachable provider defect, since the current OpenAPI requires those fields.
- Recorded the reusable provider-contract/stub lesson under the registered checkout's learnings/LESSONS.md and learnings/history/2026-10-10-formspark-pagination-contract.md, left uncommitted for the operator as required by check-issue.

## Test-Change trailers

`git log abf845de2f4d988dc01f82e38271a272b65eabd3..HEAD --format='%h %B'` contains **no Test-Change trailers**. All five test paths are new relative to the target, per src/test-files.ts. Intermediate edits to the newly introduced domain tests remove obsolete pre-implementation stub assertions, and the final client edit adds the reported fail-first path assertion. No target-existing assertion, fixture or recorded output was changed or deleted. F1 identifies the incorrect new pagination expectation and cites the provider contract for its repair.

## Phase result

`akrogon phase formspark-integration check.repair --slot B --verdict fix` returned `moved check.repair` (exit 0).

## check.repair — 2026-10-10

Repairs cover B-F1 (pagination) and B-F2/A-F1 (doctor count failure), with one test commit and one fix commit per defect. No plan/design edits, operator actions or items handed to A.

- B-F1: test commit `6f54c6e64`, fix `ac7341aec`. `bun test ./integrations/tests/formspark-client.test.ts`: before 12 pass/1 fail, startingAfter expected cur-2 but received null on request two. After 13 pass/0 fail, 52 assertions, exit 0. Changed old test expectation is authorized by the provider OpenAPI cited in F1.
- B-F2/A-F1: test commit `c4b9256ff`, fix `26320418e`. `bun test ./integrations/tests/formspark-doctor.test.ts`: before 9 pass/1 fail, ok expected false but received true. After 10 pass/0 fail, 52 assertions, exit 0. Exhausted 500 retries now produce action-needed, a failed workspace step and formCount:null. Existing healthy-count tests remain green.

Live proof grant comparison before mutation: readiness.yaml grants[0], identity FORMSPARK_TOKEN from the named holder .env through bun --env-file. Planned targets are its configured workspace, one new akrogon-proof-20261010-9 form (second and last of the cumulative maximum two), and retained fixture nqyUz0BsP. Operations are granted GETs, POST /forms once, spamProtection-only PATCH on the new form and the retained fixture, DELETE only the newly created form, and authenticated GET-404/list absence confirmation. No submissions. The new form is deleted in finally on success or failure. The retained fixture is not deleted. All proof receipts live in a temporary client repo.

Verification results and actual phase result follow below.

### Done-criteria proof after repairs

Live command: `bun --env-file=/home/ivan/Work/personal/MDConsultingNY/formspark-proof/.env $TMPDIR/formspark-repair.aqjzot/proof.ts`, exit 0. The temporary script invoked the actual integrations/_runner.ts CLI in an isolated temporary client repo, asserted stdout shape and exit codes, and was deleted after success along with the temporary receipt repo. Logs remain at `/tmp/akrogon-1000/formspark-integratio-4c5bfd629a78/formspark-repair.aqjzot/` (live.log and per-run stdout.json/stderr.log files). No credentials were printed or saved.

1. Criterion 1: live doctor ready/exit 0. Token scopes and expiry, configured workspace plan/quota/count, all visible workspaces and FREE flags asserted. Count 15 matched the authenticated baseline listing.
2. Criterion 2: exactly one new form `tYvsNcBtw`, name `akrogon-proof-20261010-9 - Website - Lead Form`. Authenticated GET verified workspaceId, two recipients, byte-equal spam words, automaticSpamFilter:true, customHoneypot:null and emailThreading:true. Receipt pending with confirmation unknown. Rerun returned the same ID and count stayed 16. Intent/returned-ID save ordering remains covered by the unknown-POST and unverified-recovery tests in the passing integration suite.
3. Criterion 3: new form remained pending, action-needed/exit 1, action named the exact form name/ID and dashboard Botpoison-secret paste. Retained `nqyUz0BsP`, seeded pending in the temporary receipt, passed the granted no-op BOTPOISON PATCH/read-back flow, became ready in result and receipt, exit 0, count unchanged.
4. Criterion 4: full integration suite includes input validation, cap/zero-missing, workspace checks, drift, recovery and recipient-info-only cases. Additional live bad-input run reported six problems across five types with exit 1 and unchanged count, without creation.
5. Criterion 5: unit tests verify GET retry warnings and full error context plus never-retry-writes/creating halt. Live bogus recorded ID yielded GET /forms/NOPEnonex 404 not_found with empty stdout and exit 1.
6. Criterion 6: the live script asserted the complete stdout key set for all provision JSON results and actual CLI exit codes. Pending and newly-ready results contained confirmation-unknown recipients. Thrown failure had empty stdout. Existing artifact/error-context tests passed in the integration suite.

Cleanup: DELETE only `tYvsNcBtw`, then authenticated GET returned 404 and workspace listing contained no new proof form. Count restored to 15, with only the four retained akrogon-proof fixtures present. Both granted cumulative creates have now been used (`ov1MLpZJ7` in implementation, `tYvsNcBtw` in repair), and both are deleted. No retained resource was deleted and no submission was sent.

### Checks after repairs

- Every configured check is run with its printed flock/frozen-install prefix. parity, contracts, test, test_changed: each exit 0. AKROGON_BASE explicitly set to the reviewed base for test_changed. Logs: parity.log, contracts.log, test.log, test_changed.log under the repair log folder above.
- `bun test ./integrations/`: exit 0, 405 pass, 0 fail, 1302 assertions, 21 files. Log: integrations.log.
- `bun run integrations:verify`: integrations: ok, exit 0.
- `bun run hooks:typecheck`: exit 0.
- Configured selftest: exit 0, 3491 pass, 0 fail, 22933 assertions, 232 files, 221.06 seconds. Log: selftest.log. Every configured checks command passed. merge_checks are reserved for merge and were not run.

The three test-changing repair commits carry Test-Change trailers citing the provider contract or done-criterion 1. No old assertion was deleted. No B-held reusable Nit remains.

Repair head: `26320418e678da3a4aef35bd15cb6c600ca84d1d`. Worktree clean. All Fixes repaired. Nothing handed to A. No operator actions.

`akrogon phase formspark-integration merge --slot B` returned `moved merge` (exit 0).

## merge — 2026-10-10

Attempt: `43795868-a984-4886-aad1-6bce07dcc873`. Applied top: `26320418e678da3a4aef35bd15cb6c600ca84d1d`. Refreshed AKROGON_BASE/build target: `abf845de2f4d988dc01f82e38271a272b65eabd3`. HEAD equals the supplied top and the worktree is clean. No carried members. No fetch, rebase or commit performed.

Read the completion context of both formspark-api leaves. Build wiring remains separate from this integration leaf. No additional Formspark mutations are required or performed, and the two leaf-created proof forms remain deleted with authenticated absence already recorded. Retained fixtures remain for build-wiring proofs.

Every configured checks command, followed by merge_checks.verify, is being run with the printed flock/frozen-install prefix. merge_covers is empty. Logs: `/tmp/akrogon-1000/formspark-integratio-4c5bfd629a78/formspark-merge.o16fYe/{parity,contracts,test,test_changed,selftest,verify}.log`. parity, contracts, test and test_changed passed with exit 0. Final selftest/verify results and lifecycle result follow before this pass finishes.

Final merge verification: every configured checks command (parity, contracts, test, test_changed, selftest) and merge_checks.verify exited 0 on the recorded top. selftest: 3491 pass, 0 fail, 22933 assertions, 232 files, 220.84 seconds. framework:verify completed successfully, including hooks, contracts, types, lint, integration tests, build/browser suites, deployment, network and site validation; its parallel core completed in 446.30 seconds. No advisory failures. HEAD remains `26320418e678da3a4aef35bd15cb6c600ca84d1d`; no code edits or commits during merge.

First merged --check call refused uncommitted test-generated files. Initial worktree was clean. framework:verify's scan-context-loading.ts writes context-loading-coverage.md (line 240), and the Python fixture generated __pycache__/verify-canonical-pull-fixture.cpython-314.pyc. Restored only that generated coverage report from HEAD and deleted only that generated bytecode/cache directory. No source change or commit, and the checked HEAD is unchanged. Retrying the check gate on the now-clean worktree.

merged --check returned ok (exit 0), accepting the tested top and Test-Change trailers. Completion context: integration provisioning and diagnostics are complete, while formspark-build-wiring remains open.

`akrogon phase formspark-integration merged --slot B --attempt 43795868-a984-4886-aad1-6bce07dcc873` returned `moved merged` (exit 0). No issue complete or epic complete line was emitted, so no completion broadcast is due. The Formspark build-wiring leaf remains open.
