# Review B — website-form-closure

Date: 2026-11-12
Phase: check.review, initial blind review
Base: `b0af6392815c5a48566cdb238d8aacf0ceddc851`
Reviewed head: `1cb1af3df860fe103b5e251e0eee99d9a4de0233`
Verdict: **fix**

Reviewed all 21 changed paths against the brief, design, plan including implementation notes, implementation report, and affected live contracts. No peer review was read. No product or test source was changed or committed.

## Fixes

### F1 — Production calls bypass the missing/empty-dist halt

Location: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:451-459`.

Source: the real `run-review-deploy.ts` calls `runReviewDeploy` without dependencies, and the bring-up/go-live callers likewise default to no injected verifier. If the configured assets directory is absent or empty, `if (verify === undefined) return` skips the gate. A missing dist is explicitly a done-criterion 4 scenario, not an upstream invariant that this check may assume away.

Consequence: a production website deploy proceeds without checking any forms instead of halting `FORM_DELIVERY_DIST_MISSING`. The focused probe reused the existing real handoff/config fixture with no checker injection and no dist. It completed `review_deploy` and recorded commit, push, remote verification and build trigger. The report acknowledges this bypass but calls it a limitation; the locked criterion requires the opposite behavior.

Evidence: `check review-b-deploy-probes-valid: 0 implementation/check-review-b-deploy-probes-valid-1794522143483-2049132.log`, read back through `akrogon log`. The existing three missing-dist tests inject a verifier, so they cannot catch this production branch.

Required repair: apply the same missing/empty-dist halt with the default real verifier and an injected verifier, include the required canonical-build remedy, and cover the production-default path.

### F2 — review-deploy contacts GitHub and writes configs before checking forms

Location: `deploy-core.ts:2705-2733`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:131-149`; `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md:35`.

Source: a non-dry website review deploy with a failing form resolves the remote first. The default resolver executes `git ls-remote ... origin ...`, contacting GitHub for the configured GitHub remote. It then writes deploy.yaml and wrangler.jsonc before invoking the form gate.

Consequence: a missing credential or inaccessible remote masks `FORM_DELIVERY_FAILED`, and a failing local form check can leave modified review/config state. This violates criterion 4's before-any-GitHub-call requirement and the design's explicit attachment before remote resolution and both config writes. The newly changed phase doc describes the wrong ordering, so fix that text with the code.

Evidence: the same kept deploy probe recorded `events=["remote","form-check"]` and `config_changed=true` before `FORM_DELIVERY_FAILED`. The committed test named "before the remote read and config writes" does not track remote resolution: `successfulReviewDependencies` returns a remote without adding an event. Its new config assertion also accepts the mutated review-on state.

Required repair: move the static website gate immediately after the config read and before remote resolution/writes, with a regression assertion that observes those boundaries.

### F3 — POST evidence is shared across forms on the same page

Location: `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts:287-297,359-375,449-480`.

Source: a built page containing two in-scope forms. `posts` is reset once per page, not per submission, and the next form reload keeps the first form's recorded POST.

Consequence: two functioning native forms falsely fail `multiple_posts` on form 1. More seriously, a dead second form with the same action passes by reusing the first form's POST. This violates checking each form independently and criterion 2's no-POST and two-POST results.

Reproduction: make index.html contain two copies of `<form method="POST" action="https://submit-form.com/lead"><input name="name" required><button>Send</button></form>`. CLI exits 1 with form_index 1 / multiple_posts. Give the second form id `b` and add `document.getElementById("b").addEventListener("submit", e => e.preventDefault())`; CLI exits 0 with no findings despite that form sending nothing.

Evidence: `check review-b-browser-probes: 0 implementation/check-review-b-browser-probes-1794522049936-2044235.log`, read back through `akrogon log`. Both results were observed in real Chromium through the CLI. The command succeeds because it records the observed defects, not because delivery is correct.

Required repair: isolate request evidence to each actual submit, including across its reload, and test both the working pair and the dead second form.

### F4 — WebSockets escape the network interception

Location: `verify-form-delivery.ts:238-284`, browser context setup.

Source/scenario: an inspected built page starts a WebSocket. The sole `context.route("**/*")` handler does not intercept WebSocket connections, and no WebSocket interception is installed. Criterion 3 explicitly prohibits requests leaving the machine and requires other external requests to be aborted and listed.

Consequence: page JavaScript can connect to a live remote during this supposedly isolated check, while the report returns success with an empty aborted_requests list. Replacing the loopback receiver in the reproduction with a remote WebSocket host follows the same unhandled transport path.

Reproduction: serve index.html containing `<script>new WebSocket("ws://127.0.0.1:<receiver-port>/leak")</script>` and run the CLI, with a separate loopback TCP receiver so the proof itself makes no outside call. That receiver observed the actual `Upgrade: websocket` handshake. The CLI exited 0, findings and aborted_requests both empty. The receiver's different origin exercises the external-connection path, not the check's own static server.

Evidence: the browser probe log above records `websocket-receiver.received_upgrade=true` alongside the empty report. Required repair: prevent and report WebSocket connections before page scripts execute and add a network-receiver assertion for the isolation contract.

### F5 — review-deploy runs the new gate for EmDash

Location: `deploy-core.ts:2732-2733`.

Source/scenario: a website config with valid `worker.runtime: emdash` passed to non-dry runReviewDeploy. Unlike bring-up and go-live, this call site has neither an earlier EmDash return nor a runtime guard.

Consequence: the static-dist check runs for EmDash and can block its review deploy. Criterion 5 and the design Scope section explicitly exclude EmDash from this check.

Evidence: the focused deploy probe used a schema-valid EmDash worker from the existing `joinProjectConfig({ runtime: "emdash" })` helper and observed `checker_called=true`, then `FORM_DELIVERY_FAILED`. The valid probe log cited under F1 contains this result. Existing committed scope tests cover EmDash go-live only.

Required repair: restrict this call site to static runtime and prove the EmDash review-deploy skip.

### F6 — Criterion 2 timeout outcomes have no tests or recorded proof

Location: `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts`; `implementation/report.md` C2 and Known limitations.

Required scenario: criterion 2 requires distinct navigation-timeout and submit-timeout findings. The plan names cases for both. The committed 14-test file contains neither case nor an assertion for either reason. Reading the complete current library test log confirms neither scenario ran.

Consequence: no test would catch either required timeout result being absent or misclassified. The report incorrectly says these fixture cases exist and pass, including a simulated stuck-button fixture that is not present. This is a material verification gap under the review rule for a done-criterion with no test catching its failure.

Evidence: `implementation/check-c1-form-delivery-final2-1794521917953-2023882.log` contains the 14 test titles, 14 pass, 0 fail, 32 assertions, and no timeout case. `rg -n 'timeout|submit_timeout|navigation_timeout' .../verify-form-delivery.test.ts` found no match.

Required repair: add the missing cases through the existing Bun/CLI/Chromium fixture boundary, show the deliberate-break evidence and a current passing planned command, and correct the report. This needs cases in existing machinery, not a new runner.

## Verification and proof audit

- Existing current library proof was read through `akrogon log`: `check c1-form-delivery-final2: 0 implementation/check-c1-form-delivery-final2-1794521917953-2023882.log`. Its 14 cases pass, but F3/F4/F6 are not covered.
- Existing deploy proof was read through `akrogon log`: `check c4-c5-deploy-gate-final: 0 implementation/check-c4-c5-deploy-gate-final-1794521712860-1965310.log`. It runs 16 cases, filters 422. Its green result remains current: the only later changed test input is the separate library test file's CLI-path lint correction. Its assertions do not catch F1/F2/F5.
- The plan initially writes `-t "form-delivery"`; the actual proof uses `-t "form delivery"` to match the real describe title. This selects the intended 16 cases rather than weakening their scope. The plan records the no-seam red and the unguarded-call deliberate break for the same cases. The implementation report should explicitly state this command correction and the existing equivalence evidence during F6's report correction.
- Required configured check receipt is green on the reviewed head: `implementation/check-cheap-1794521898103-2013521.log`, read through `akrogon log`. It includes contracts:verify, skills:scan and sections:scan. `framework:verify:cheap` does not run deploy-core or form-delivery tests. The report's suggestion that this verify run also reran the full deploy file is inaccurate. Separate focused proof logs remain as stated above.
- Existing contracts proof `implementation/check-u3-contracts-verify-1794520711521-1883390.log` was read back, exit 0. Blueprint phase order, route keys, forms/analytics/font handoffs, build-verify compile guard, restore/report/continue contract and remediation-coverage static branch match criteria 6/7. Their text-only proof limitation is locked by the design.
- Setup before dependency-using probes: `check review-b-setup: 0 implementation/check-review-b-setup-1794522016861-2039274.log`, read back. Used the configured frozen-lockfile setup under the akrogon install lock.
- Focused probes: browser log above and `check review-b-deploy-probes-valid: 0 implementation/check-review-b-deploy-probes-valid-1794522143483-2049132.log`, both read back in full. The earlier `review-b-deploy-probes` run exited 1 because my EmDash probe supplied an invalid schema fixture (runtime without worker.emdash), before calling the target. The corrected schema-valid fixture passed all three observation tests. This was a probe-fixture mistake, not a configured-check failure or a base red.
- No required checks were disabled, filtered or skipped by the leaf. No full-check rerun was needed on unchanged source with a current green receipt. No covered operation was launched. Grants are empty, paid/live count is zero, and the reviewed artifacts name no unexplained paid activity.

## Test-Change trailers

All trailers in base..HEAD were inspected against their changes and sources. The path rule from akrogon `src/test-files.ts` matches both affected test files.

1. `deb2638078`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts website-form-closure plan.synthesis: adds the form delivery gate describe block (criterion 4 and 5 cases); no existing expectation changed`. Accepted as added cases, no changed old expectations.
2. `f1fe95d021`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts website-form-closure implement: runFormDeliveryCli uses the saved realSpawn so wrangler spawn stubs do not eat the real check; no existing expectation changed`. Accepted: installUploadSpawnStub replaces Bun.spawn, and the CLI cases must actually spawn Bun.
3. `ba513f7a52`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts real output: verify-form-delivery exits 1 with unfillable:no enabled submit control on a form lacking a submit control (library requirement proven by its committed unfillable case); fixture gains a submit button, no existing expectation changed`. Accepted: the injected real-check case is intended to deliver and its recorded unfillable result explains adding the control.
4. `ecb727b25f`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts design D7: the seam defaults to the real run, so existing calls get a passing fake via one top-level mock.module; real-check cases spawn the CLI unaffected; no existing expectation changed`. Accepted against the locked existing-call fake design and plan IN1. New boundary cases still inject the seam and real cases invoke the CLI. This does not justify F1's separate production skip.
5. `1cb1af3df8`: `Test-Change: .claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts real output: biome lint/correctness fileURLToPath error on new URL().pathname; resolve via fileURLToPath, no expectation changed`. Accepted as the linted filesystem URL conversion. Current library proof ran after this change.

## Documentation, consumers and scope

Started from docs/reference-index.md and .claude/skills/AREA.md, then opened the affected behavior docs, including unchanged setup.md's Pre-build CSP policy contract and post-build-gate.md's freshness contract. No AREA.md was added, edited or deleted, so no changed AREA path listing is applicable. No learning line was removed or reviewed as input.

Traced setup-core's guarded-smoke invocation of run-bring-up.ts, EmDash launch/end-offer's bring-up calls and the early join/EmDash returns, and the existing formspark build-wiring proof's declaration endpoint. The new build-verify phase does not alter that proof's dispatched declaration path. No additional consumer edit is required by those traces. Existing source-backed exclusions remain as locked.

## Operator actions

None. All findings are actionable without credentials or new live authorization.

## Nits

None retained. No reusable Nit lesson write is required before this fix verdict.

## 2026-11-12 — check.repair B

Input head: `1cb1af3df860fe103b5e251e0eee99d9a4de0233`. Re-read both reviews, the brief, design, plan with implementation notes, implementation report and check-issue references. No branch refresh. Repair head: `14fedc4467`.

### Repairs

| Finding | Reproduction commit | Fix commit | Repair |
|---|---|---|---|
| F3 / A.F2 | `dfdb40abf9` | `46e2c636a0` | Clear POST evidence immediately before each form's fill/submit, after any reload. One reproduction test exercises both a functioning pair and a dead second form sharing the action. |
| F4 | `864c1e9f29` | `0962fb8366` | Install context-wide WebSocket interception before creating a page, record each URL, and close it without connecting to the server. The reproduction uses a separate loopback HTTP receiver and checks both no handshake and the reported aborted URL. |
| A.F3 | `ac3fc1ff5b` | `807dc95ab0` | An assets-only dist now returns a helper_error finding, so the CLI exits 1 instead of silently passing without exercising a page. |
| F5 | `b276442c33` | `14fedc4467` | Add the static-runtime condition to review-deploy. The reproduction executes a complete schema-valid EmDash review deploy and asserts the static verifier was never called. |

Each finding has one new reproduction test and a separate product fix commit. Every reproduction commit carries its exact test-file Test-Change trailer naming its finding/source or required criterion. No existing test expectation, fixture, recorded output, docs or index was changed by B. Product changes are confined to the library and deploy-core.

The same-buffer search found only one POST collector and one per-route reset in this library; the new per-form reset handles every caller through the shared verifier. Page-level CSP violations deliberately remain page-scoped: the locked design requires violations on a failing form's page to accompany its finding, including load-time SDK blocks. Clearing them before each form would discard that evidence. A.N1 therefore adds no separate repair. Bring-up already returns from EmDash before its gate and go-live already has a static guard; review-deploy was the sole missing runtime condition. The zero-route early success was the only such route-count return in the verifier. Playwright's installed types document that routeWebSocket without connectToServer makes no network connection, and close returns a Promise; those are the APIs used here.

### Before/after evidence

All runs below used akrogon run-check, completed with a check line, and their kept logs were read back using akrogon log. No run was killed or abandoned. The red runs are the intended assertions against each demonstrated leaf defect, not base reds.

Library regression command prefix: `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/`.

- F3: add `-t 'each form uses only its own submission evidence'`. Red on the product preceding `46e2c636a0`: `check repair-b-f3-red: 1 implementation/check-repair-b-f3-red-1794522400911-2076059.log`; working pair falsely reported multiple_posts and dead second form passed. Green after the fix: `check repair-b-f3-green: 0 implementation/check-repair-b-f3-green-1794522415621-2077362.log`.
- F4: add `-t 'WebSockets are blocked and listed'`. Red preceding `0962fb8366`: `check repair-b-f4-red: 1 implementation/check-repair-b-f4-red-1794522431627-2079079.log`; receiver saw one request and aborted_requests was empty. Green: `check repair-b-f4-green: 0 implementation/check-repair-b-f4-green-1794522444986-2080107.log`; zero receiver requests, URL listed.
- A.F3: add `-t 'a dist without built HTML'`. Red preceding `807dc95ab0`: `check repair-b-a3-red: 1 implementation/check-repair-b-a3-red-1794522464377-2081373.log`; exit 0 with no findings. Green: `check repair-b-a3-green: 0 implementation/check-repair-b-a3-green-1794522473973-2082212.log`; exit 1 with helper_error.
- F5: `bun test --isolate --timeout=60000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'review_deploy on an emdash runtime'`. Red preceding `14fedc4467`: `check repair-b-f5-red: 1 implementation/check-repair-b-f5-red-1794522490821-2082784.log`; calls contained verify. Green: `check repair-b-f5-green: 0 implementation/check-repair-b-f5-green-1794522499832-2083684.log`; review_deploy completed with no checker call.

### Handed to A

- F1 / A.F1: test-expectation correction exception. Existing legacy deploy cases explicitly expect a successful non-dry website deploy without any dist, and the implementation report calls that the test contract. Removing the shared helper's uninjected skip requires correcting that premise in existing tests/fixtures. Repair the default path at the shared gate under criterion 4; injecting only the production wrappers would retain the contract violation for other real callers such as guarded smoke and the exported default seam.
- F2: test-expectation correction exception. Moving the gate before remote resolution and config writes contradicts the existing review-deploy failure test's explicit `config.review` on-state assertion. Correct it against criterion 4 and the locked attachment ordering, observe remote resolution in the test, and update the phase doc's currently wrong ordering claim.
- F6: missing-case and proof-command-correction exceptions. Criterion 2 still needs navigation-timeout and submit-timeout cases through the existing Bun/CLI/Chromium fixture helper, with deliberate-break/current-green evidence. Correct the implementation report's unsupported timeout claims and its claim that cheap verification reran the deploy suite. Record the planned `-t "form-delivery"` to actual `-t "form delivery"` correction with the equivalence evidence already identified in the initial review. No new runner, paid operation or live authorization is needed.

No operator actions are open. The handoff exceptions are the check-issue check.repair rules, not a request for operator permission. No reusable Nit is retained by B: A.N2 is covered by F2, A.N3's stated helper mismatch is not present in the current plan D7, and A.N4 does not describe a failure of the current existsSync-based policy_status expression.

### Current planned proofs and handoff state

All following runs completed on committed repair head `14fedc44678ef9e100ee87352dedc40da36d91ac` after the last change to their inputs. Logs were read back through akrogon log.

- `akrogon run-check --name repair-b-c1-c3-library -- bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/`: `check repair-b-c1-c3-library: 0 implementation/check-repair-b-c1-c3-library-1794522539209-2085178.log`; 17 pass, 0 fail. This is the planned unfiltered C1-C3 command, including the original tests B did not write. It confirms existing SDK/CSP, no-POST, duplicate-POST, wrong-action, missing-token, unfillable, skip and nonfatal-violation results remain green. It does not supply the missing timeout cases in F6.
- `akrogon run-check --name repair-b-deploy-regression -- bun run test:cf-workers-deploy`: `check repair-b-deploy-regression: 0 implementation/check-repair-b-deploy-regression-1794522603197-2085175.log`; 599 pass, 0 fail across 11 files, 3574 assertions. This is the existing runner the plan explicitly requires to remain green. No filter was used, so all original C4/C5 cases, three real-check route cases, existing join cases and the new EmDash skip case ran. Green legacy cases do not resolve the incorrect expectations handed to A under F1/F2.
- `akrogon run-check --name repair-b-skills-typecheck -- bun run skills:typecheck`: `check repair-b-skills-typecheck: 0 implementation/check-repair-b-skills-typecheck-1794522519475-2085171.log`.
- Before the dependency-using proofs, the configured frozen-lockfile setup was run under the shared install lock: `check repair-b-setup: 0 implementation/check-repair-b-setup-1794522387009-2074871.log`.

C6/C7 text inputs and their dependencies are unchanged by this repair, so earlier proof stands. No configured checks or merge_checks were run in this check.fix handoff; check-issue reserves akrogon verify for a move to merge. No covered/live/paid operation, credentials or grants were used. Each fixture receiver was stopped in finally and CLI fixture directories were removed by the existing exit cleanup. No temporary helper files were created. Final git diff --check is clean and the worktree has no uncommitted changes.

Disposition: four distinct behavior fixes repaired (F3/A.F2, F4, A.F3, F5); F1/A.F1, F2 and F6 remain handed to A. Request check.fix, not merge.

## 2026-11-13 — check.review B after check.fix

Verdict: **fix**.

Prior reviewed base/head: `b0af6392815c5a48566cdb238d8aacf0ceddc851` / `1cb1af3df860fe103b5e251e0eee99d9a4de0233`. B's intermediate repair head was `14fedc44678ef9e100ee87352dedc40da36d91ac`. A's report records refresh to base `21c0a3a14f8b8c806be0f1dd6db1a08b66ab18fe`, handed-off head `aeb2ec49ecb9792a4c373d22e6f896f0bd879e4b`; actual reviewed head is `833c42bdf5f3421c202127d5c2dd3bf73696d2c5`. The latter adds Test-Change metadata only and has the same tree as aeb2ec49ec.

Computed the required range-diff independently: `git range-diff b0af6392815c5a48566cdb238d8aacf0ceddc851..1cb1af3df860fe103b5e251e0eee99d9a4de0233 21c0a3a14f8b8c806be0f1dd6db1a08b66ab18fe..aeb2ec49ec`. `check review-b-repair-range: 0 implementation/check-review-b-repair-range-1794529095201-1804040.log`, read back with akrogon log. The original eight commits are equivalent, followed by B's eight repair commits and A's three repair commits. Reviewed those added repairs and the metadata-only head, not main's redirect changes. No conflict-resolution change appeared in the original commits.

### Earlier findings

- F1 / A.F1: repaired. The shared gate always halts on absent/empty output, including the uninjected default, and now names the canonical-build remedy. Three new route cases exercise the default missing-dist path. Existing fixture changes are supported by criterion 4's required pre-build premise; the old sitemap-stage missing-dist expectation is superseded by the mandated earlier form gate.
- F2: repaired. The static website gate now immediately follows config read/dry-run resolution, before registry/remote access and config writes. The test records remote resolution and compares both configuration artifacts before/after the halt. The changed review-deploy phase doc agrees with the code.
- F3 / A.F2, F4, F5, A.F3: prior B repairs remain present after rebase, including the independent POST reset, WebSocket interception, EmDash skip and no-HTML helper_error. Their cases pass in the current library/deploy logs.
- F6: the two missing cases now exist and ran on the latest code. The submit-timeout deliberate break reports no_post instead and fails the intended assertion. The navigation deliberate break times out the Bun test at 60 seconds with its runner summary. The newly added timeout implementation introduces F7/F8 below, so a green suite does not close those defects.

### F7 — A navigation finding now crashes the CLI instead of exiting 1

Location: `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts:544-564`, introduced in `9412a5a67e`; timeout test at `verify-form-delivery.test.ts:300-312`.

Source/scenario: the navigation-timeout outcome explicitly required by criterion 2. The real CLI is also the interface the changed remediation-coverage stage invokes. With the same endless-script dist used by A's new required-case test, verifyFormDelivery returns a navigation_timeout finding and writes its JSON, then exitCli unconditionally calls process.abort for that finding.

Consequence today: this normal checker failure becomes a SIGABRT process crash. The leaf's locked CLI contract is exit 0 for a pass, exit 1 for findings and exit 2 for usage (design Leaf architecture, plan D1, and the CLI's own header), not a crash signal. The implementation report's statement that callers do not consume exit status does not change that contract. The new test's `not.toBe(0)` assertion accepts the crash and cannot catch this regression.

Evidence: `check review-b-timeout-contract: 0 implementation/check-review-b-timeout-contract-1794529221768-1856801.log`, read back with akrogon log. Its supervising process completed normally and recorded the CLI's natural termination: `exit: -6` (SIGABRT), elapsed 40913 ms, and a JSON navigation_timeout finding. No reviewer killed this run. The outer command is an observation probe, so its exit 0 records the defect rather than a passing product contract.

Required repair: preserve bounded cleanup and return the documented finding exit status without aborting the checker. Make the timeout case enforce that contract rather than accepting any nonzero signal result. This defect is introduced by the repair, not a reopened initial-review concern.

### F8 — Successful exported calls retain the new watchdog timers for 35 seconds

Location: `verify-form-delivery.ts:229-232,338-342`, introduced in `9412a5a67e`.

Source: the exported verifyFormDelivery function used in process by the production-default gate in all three deploy routes. Every successful navigate creates a referenced 35000 ms timer; Promise.race returning from page.goto does not cancel that losing timer. closeRace likewise retains each 5000 ms timeout even when its close promise resolves.

Consequence today: a completed successful check leaves live timers behind in its caller. A caller ready to exit waits for the navigation watchdog, and repeated calls retain unnecessary active handles until those deadlines. The CLI's explicit process.exit masks the problem from every existing CLI-based library test and the real-check seam tests, which also spawn the CLI instead of using the exported implementation.

Evidence: the same completed probe called the actual exported function over a valid built page with no forms. It returned findings [] in 330 ms, but the Bun process naturally exited only after 35344 ms, with no subsequent work. This uses the real exported implementation and normal passing build content; the new timer's exact 35000 ms lifetime explains the observed delay. It is not a manufactured malformed-input case.

Reproduction: in a fresh Bun process import the verifier, await verifyFormDelivery on an index.html dist, print the report and elapsed function time, and allow natural exit. The log records both return and process times. Required repair: release watchdog timers when the raced operation settles, including every navigation and cleanup call, and prove that a completed imported call leaves no watchdog holding its process alive.

### Verification and proof audit

- `implementation/check-fd-suite-postrebase-1794528974598-1731496.log`: read in full with akrogon log, 19 pass / 0 fail, 40 assertions, including both new timeout cases. It ran after the latest source/test changes on aeb2ec49ec. The metadata-only 833c42bdf5 adds no new input. The navigation case accepts F7's crash and the suite never exercises F8's natural-exit path.
- `implementation/check-deploy-core-postrebase-1794529033034-1766261.log`: read back, 442 pass / 0 fail, 2630 assertions, including all three default missing-dist cases and the strengthened ordering test. No prior test was removed or disabled. The full-file invocation includes the planned form-delivery cases. The report did not preserve the requested explicit old/new filtered-command correction, but this full-file run objectively includes the intended cases, so that metadata omission adds no correctness blocker.
- `implementation/check-f6-break-navtimeout-1794528281802-1306805.log`: read in full, 1 failed Bun test with its own timeout verdict and summary. `implementation/check-f6-break-submittimeout-1794528304805-1390773.log`: read in full, 1 failure at the submit_timeout assertion, actual no_post. These establish that the newly added cases can go red, not that the crash/handle behavior is correct.
- Configured cheap output `implementation/check-cheap-1794529056300-1779198.log`: read back; stages complete green, including the typechecks and contracts/scans. It is current for the same aeb2ec49ec/833c42bdf5 tree. No required checks were rerun merely for review. No known-red judgment was needed.
- Before the new dependency-using probe, ran the configured setup under the install lock: `check review-b-recheck-setup: 0 implementation/check-review-b-recheck-setup-1794529156990-1826390.log`. The new timeout-contract probe above completed with its own check line. Its two fixture directories were removed in finally, and the temporary supervising script was removed after the run. No source/test file or commit was changed by this review.

### Test-Change trailer audit

The original eight rebased commits retain their previously reviewed trailers and equivalent diffs. B's four reproduction commits (`046694bd54`, `ce7c79ea03`, `b372a136e9`, `d212aeafe0`) preserve the earlier accepted finding/criterion sources and exact test-file paths. A's new test changes in `9412a5a67e` and `853d5bda9a` name F6 and F1/F2 in their original trailers; metadata-only `833c42bdf5` supplies the exact paths and the brief/finding source for each. Their sources support adding timeout cases, seeding legacy build fixtures, removing those fixtures in missing-dist cases, changing the superseded missing-build halt, and asserting no pre-gate side effects. F7 specifically rejects the new navigation test's acceptance of any nonzero result because it hides the newly introduced CLI contract violation. No other changed expectation lacks a supported source.

No AREA.md changed in this repair, so no changed AREA path listing applies. The changed review-deploy phase page was opened and matches the repaired attachment order. Unchanged C6/C7 docs retain their earlier review. No lesson line changed or was read as review input, and no reusable Nit is retained. No paid, covered or live operation was launched, grants remain empty, and no operator action is required.

Disposition: original findings repaired; two new repair defects F7/F8 block merge. Request check.repair with verdict fix.

## 2026-11-13 — check.repair B, round 2

Input reviewed head: `833c42bdf5f3421c202127d5c2dd3bf73696d2c5`, base `21c0a3a14f8b8c806be0f1dd6db1a08b66ab18fe`. Re-read the check-issue skill and references, brief, design, plan, report and latest B re-check findings from disk. Only the latest open findings F7/F8 are repair input. No refresh or changes to locked decisions.

### F8 repaired

Reproduction commit: `abb0df1fb61bb6e5d83bd2c5f121ffc85cd9c3b8`. Product fix: `e5438f5aa069640a3cbd91f22587dfbfd3b713ab`.

The one added reproduction uses a fresh Bun process importing the actual verifier, prints the completion timestamp and findings, and allows natural exit. It asserts passing behavior and that exit follows completion within one second. Unlike the existing CLI cases, no process.exit hides retained handles. The assertion measures only the delay after the verifier returns, not browser startup or verification time.

Before the fix, `check repair-b2-f8-red: 1 implementation/check-repair-b2-f8-red-1794529499635-2050206.log` reported 34962 ms after completion against the 1000 ms bound (whole test 35.29 s). After the fix, `check repair-b2-f8-green: 0 implementation/check-repair-b2-f8-green-1794529518517-2081838.log` passed in 316.89 ms total. Both completed with the Bun runner's summary and were read back through akrogon log. Command for both: `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/ -t 'a completed verifier releases watchdogs'`, run through akrogon run-check with the labels above. The reproduction commit's final Test-Change trailer names the exact existing test path and F8's actual exported-API source.

Root-cause and sibling search: the earlier timeout repair used Promise.race but discarded both timer handles; forced CLI exit hid the leak from its tests. Searched every Promise.race, setTimeout, navigate and closeRace use in this verifier. Both watchdog families now hold their timer handle and clear it when the underlying operation fulfills or rejects. The same navigate helper covers first load and reload, and closeRace covers page, trace, context and browser cleanup. The 100 ms polling sleep is awaited to completion, and the CLI's separate kill fuse is already unreferenced and belongs to F7. No other abandoned watchdog was found. This fix changes no timeout budget, result classification or cleanup-error disposition.

### Handed to A

- F7: test-expectation correction exception. The existing navigation-timeout test explicitly accepts any nonzero exit, while the locked design/plan D1 requires findings to exit 1. Replace that assertion and its crash-accepting comment, then repair the CLI abort/fuse path with red-before/green-after proof of exit 1 and the navigation_timeout report under the existing fixture command. Prior completed probe `implementation/check-review-b-timeout-contract-1794529221768-1856801.log` recorded natural SIGABRT (-6). B has not edited that expectation or the exit path. This is the check-issue check.repair exception for “any correction of a test expectation,” not an operator blocker.

No operator action, new proof machinery, live permission or paid operation is needed. No reusable Nit is retained. No temporary helper files were created, and the added test uses the existing fixture exit cleanup.

### Current verification for round 2

Committed head: `e5438f5aa069640a3cbd91f22587dfbfd3b713ab`. All logs below were read back through akrogon log, and each proof ran after the last change to its source/test inputs.

- C1-C3: `akrogon run-check --name repair-b2-library -- bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/`; `check repair-b2-library: 0 implementation/check-repair-b2-library-1794529610299-2091179.log`. 20 pass, 0 fail, 42 assertions. This reruns the planned unfiltered library proof, including the existing cases B did not write and F8's new reproduction. The imported-call reproduction completes in 303.34 ms. The unchanged navigation test still accepts F7's crash, so this green result does not close F7.
- C4-C5: `akrogon run-check --name repair-b2-deploy -- bun test --isolate --timeout=60000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'form delivery'`; `check repair-b2-deploy: 0 implementation/check-repair-b2-deploy-1794529539841-2091182.log`. 20 pass, 0 fail, 53 assertions, 422 unrelated cases filtered. This is the focused command already used in the plan's recorded red proof, and reruns every current gate case, including the three real-CLI seam replays whose library input changed. No deploy test or expectation was modified here.
- Typecheck: `akrogon run-check --name repair-b2-typecheck -- bun run skills:typecheck`; `check repair-b2-typecheck: 0 implementation/check-repair-b2-typecheck-1794529538958-2091180.log`.
- Before these dependency-using runs, configured setup ran under the shared install lock: `check repair-b2-setup: 0 implementation/check-repair-b2-setup-1794529426004-2033430.log`.

C6/C7 inputs are unchanged and retain their earlier proofs. No configured full check set or merge_checks was run for this check.fix handoff. All runs completed with check lines; none was killed or abandoned, and no known-red judgment was needed. Final diff check and worktree status are clean. Only the library and its one reproduction test changed, with separate test/fix commits and no doc/index or locked-design edits.

Disposition: F8 repaired and verified; F7 handed to A for the existing-test expectation correction and corresponding CLI repair. Request check.fix.

## 2026-11-13 — check.review B after round-2 check.fix

Verdict: **ready**.

Base: `21c0a3a14f8b8c806be0f1dd6db1a08b66ab18fe`. Prior reviewed head: `833c42bdf5f3421c202127d5c2dd3bf73696d2c5`. B's intervening timer repair ended at `e5438f5aa069640a3cbd91f22587dfbfd3b713ab`. Reviewed head: `a52352eb620231d5e3724ff8318e9a34611cdb3a`.

Re-read the skill/references, brief, design, plan, report and latest findings. No branch refresh occurred this round: B's two commits remain in the ancestry unchanged, followed by A's test/fix pair. The report's Refresh section describes the earlier refresh already range-reviewed above. Inspected only the repair delta since the prior reviewed head, with particular review of A's two new commits; main's changes and the previously settled initial implementation were not reopened.

### Finding disposition

- F7: closed. `0ea28c2559` changes the existing navigation-timeout assertion from any nonzero exit to exactly 1 and removes its crash-accepting comment. `a52352eb62` removes process.abort, the synchronous kill command, its import and the force-killed global flag. The normal finding/usage exit-code paths are preserved. The required timeout scenario now returns exit 1 with the same navigation_timeout report. The already-existing unreferenced exit fuse is unchanged by this repair; the current required-case proof exits normally without it firing.
- F8: closed. Both timer cancellation paths from B's fix remain intact. The current full suite includes the natural-exit regression and passes it in 360.41 ms. The imported verifier no longer leaves a 35-second watchdog holding the caller open.
- Earlier F1-F6 and A.F1-A.F3 remain closed as recorded in the prior re-check. No defect introduced by this repair was found. No operator action or retained Nit remains.

### Current evidence

Read each kept log below through akrogon log, including the complete red/green runner summaries. The runs are current for the final source and test inputs; no later source/test change exists.

| Proof | Kept evidence | Judgment |
|---|---|---|
| F7 red before product fix | `implementation/check-f7-red-exit1-1794529808232-2130175.log` | The strengthened assertion expects 1 and receives 134; one failed test, runner completed normally. This is the intended product regression, not an unrelated base red. |
| F7 green after fix | `implementation/check-f7-green-1794529896362-2137988.log` | Both navigation_timeout and submit_timeout cases pass, including the exact finding exit code. |
| Planned unfiltered C1-C3 library suite | `implementation/check-fd-suite-f7-1794530011970-2230476.log` | 20 pass, 0 fail, 42 assertions. Includes F7's exact exit assertion, F8's imported-call process-exit proof and every original SDK/CSP/delivery/skip case. |
| Focused C4-C5 gate suite | `implementation/check-deploy-gate-f7-1794530020172-2301050.log` | 20 pass, 0 fail, 53 assertions; 422 unrelated cases filtered. Includes the three real-CLI replays, default missing-dist halts, ordering and scope conditions. |
| Configured checks on reviewed head | `implementation/check-cheap-1794530053513-2309788.log` | All configured cheap stages complete green, including lint, typechecks, contracts, skills/sections scans and browser ownership. The implementation report records akrogon verify green on a52352eb62. |

No proof command or runner configuration was changed by this repair. Current planned proofs already cover the changed inputs, so no redundant test rerun was launched during re-check. The unchanged C6/C7 text inputs keep their earlier accepted proof. No known-red procedure was needed.

### Trailer, docs and scope audit

The two intervening B commits and their F8 Test-Change source remain as recorded in the round-2 repair entry. A's test commit has the final trailer `Test-Change: .claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts review-B F7 (plan D1 findings exit 1): the case no longer accepts any nonzero code; it asserts the documented contract`. Accepted: the cited locked CLI outcome directly contradicts the removed permissive assertion. The path matches akrogon src/test-files.ts. A's product fix changes no test file and needs no test-change trailer. No test, case, fixture or recorded output was disabled or removed.

Opened the verifier's unchanged CLI contract and remediation-coverage's CLI invocation. No documented behavior changed: this repair restores the documented findings exit code. No AREA.md changed, so no changed AREA path listing is applicable. No doc/index, blueprint, dependency, config, lesson or excluded surface was changed in this repair. No reusable Nit lesson write is required.

All activity in this re-check was read-only apart from this review record and the phase move. No covered, paid or live operation was launched; grants remain empty and no unexplained covered activity appears in the repair report. No temporary files were created. Final diff check and worktree status are clean. Request merge with verdict ready.

## 2026-11-13 — merge wake=red

Attempt: `fd540e4a-2001-4f2a-a15b-aae2f2dc36ae`.
Prior reviewed head: `a52352eb620231d5e3724ff8318e9a34611cdb3a`.
Command-applied rebase target: `85abc872344c45dd39b53c6f1c29834a2b80fc63`.
Recorded top and tested head: `de4b2d04f7649717b6b19d0c52a5323ec29b8450`.
Rejected merge verify run: `41c895e6-e74d-4292-a430-fbc917159738`.

Read merge-issue and its shared rules, config, brief, design, plan, implementation report and both reviews. This is the already-applied top route. Worktree is clean and HEAD matches top; no fetch, rebase, code edit, commit or push was performed by B.

### Red command and evidence

The command's land process invoked `akrogon verify --attempt fd540e4a-2001-4f2a-a15b-aae2f2dc36ae`. Its recorded expanded merge command was exactly `bun run framework:verify`, which runs:

`bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core`

It ended red on the tested head above: `verify verify: 1 implementation/check-verify-1794536144322-730379.log`, `verify merge de4b2d04f7649717b6b19d0c52a5323ec29b8450: red`. Read the rejected run record and the failing output through `akrogon log` for that kept log. The top-level scripts ended with their own exit-1 verdict, not a killed or abandoned run. Cheap checks passed; the following core-stage failures block merge.

### M1 — New template phase fails the canonical handoff census

Failing unit: `.claude/hooks/tests/validate-handoff-schema.test.ts`, `blueprint-output-declarations > every non-manual shipped phase has a complete canonical handoff encoding or an explicit sibling block`.

Observed error: `global/_template:development-build-verify should have a complete canonical handoff encoding: ["Invalid workspace artifact root for input output_path: /.spec/orchestrator/state.md names global, which has no physical /global/ artifact root; got: global/property-fixture"]`.

Source in this leaf: `_template.md` now declares development-build-verify as an executable dev-build-astro route in frontmatter; the existing shipped-phase census resolves it and validates output_path under its active workspace. This is a concrete failed configured check caused by the new phase, not an unrelated base red. A must make the template phase/test handoff premise valid under the existing artifact-root contract, without weakening that contract or dropping the required criterion-6 phase.

### M2 — The producer-binding test still expects the analytics gap this leaf closes

Failing unit: `.claude/hooks/tests/producer-consumer-bindings.test.ts`, `live: every shipped blueprint resolves and the walk scan reports its classes`.

Observed diff in operatorFindings: the test expects `website/technical-seo-fix | redirect-rebuild | analytics_config_path`, but that row is absent from the actual list. The other four listed gaps remain.

Source in this leaf: `.claude/extensions/redirect-continuity/extension.yaml` now carries analytics_config_path on redirect-rebuild, as criterion 6 and the locked design require. The now-false expected gap needs a source-cited test expectation correction, which merge seat B cannot make.

M1/M2 ran through this exact hooks:selftest command:

`bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests`

The runner finished 5137 pass, 2 skip, 2 fail across 338 files, naming those two units. No hook test or guard was changed by this leaf.

### M3 — The required submit-timeout case fails under the full merge run

Failing unit: `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts`, `c2: a submit still working after the deadline without a POST is a submit_timeout finding`.

Exact stage command: `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/`.

Observed assertion: `Expected: "submit_timeout"`, `Received: "no_post"`; the case failed after 4828.66 ms instead of reaching the 15000 ms submit deadline. It exited with a finding but the required distinct classification was not observed. This is the leaf's own criterion-2 proof and cannot be covered by an unrelated known-red result. The existing implementation can leave the wait early on its 2000 ms no-POST / 1000 ms last-activity condition; the new polling fixture and that condition must be assessed against the required outcome under the real runner. Earlier isolated green results do not invalidate this recorded configured-check failure.

### Disposition and A reproduction scope

The red has direct causes in this leaf and includes a test-expectation correction. It is not a lint, generator, schema/version or recording-only repair permitted at merge. No unchanged-head retry or known-red base run is justified by the no-leaf-cause rule, and no full merge suite was rerun merely to rediscover these failures. Route to check.fix under the held attempt, with the rejected run's command, output, target and head recorded here.

A should reproduce with the narrow failing commands through akrogon run-check, preserving each command's actual exit status. Suggested scopes, not run by B:

1. M1: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts -t 'every non-manual shipped phase has a complete canonical handoff encoding or an explicit sibling block'`.
2. M2: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/producer-consumer-bindings.test.ts -t 'live: every shipped blueprint resolves and the walk scan reports its classes'`.
3. M3: `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/ -t 'a submit still working after the deadline without a POST'`; if isolation is green, retain the full-run red and trace the runner/fixture timing interaction rather than changing the verdict expectation or treating the earlier green as clearance.

No operator-only blocker, grants, paid/live launch or broadcast occurred in this pass. No merged/check gate or push was attempted. Requested next phase: check.fix for A.

## 2026-11-13 — check.review B after merge-red repair

Verdict: **ready**.

Rejected merge attempt/run: `fd540e4a-2001-4f2a-a15b-aae2f2dc36ae` / `41c895e6-e74d-4292-a430-fbc917159738`. Rejected base/head: `85abc872344c45dd39b53c6f1c29834a2b80fc63` / `de4b2d04f7649717b6b19d0c52a5323ec29b8450`. Current reviewed base/head: `85abc872344c45dd39b53c6f1c29834a2b80fc63` / `154e44671eb99da4423cf0aaae1004fff59abcff`.

Re-read check-issue and references, brief, design, plan with implementation notes, implementation report and B's merge-red ending. The current repair is one commit directly after the rebased rejected head, with no further refresh or conflict resolution. Reviewed only its three test-file changes. The prior command-applied rebase was already recorded at the merge ending; no main changes were reviewed as repairs.

### M1-M3 disposition

- M1: closed as a test-premise correction. The authorized entry is limited to `global/_template:development-build-verify`. Opened global/manifest.yaml (`scope: global`, default_artifact_root null) and the unchanged validator, which explicitly refuses a named workspace artifact-root input when the active package is global. The global template is an example for workspace blueprints, not a named physical workspace build. The concrete website blueprint phases remain in the full handoff census and the runtime validator is unchanged. This exact non-encodable template entry therefore does not weaken validation of shipped named-workspace builds or remove the criterion-6 template phase.
- M2: closed. The single removed expected operator finding is the analytics input this leaf actually binds in redirect-rebuild. That correction is directly supported by criterion 6 and the unchanged extension diff. Other expected gaps and the blocked-findings/violations assertions remain.
- M3: closed as a controlled-fixture correction. The required assertion still demands exit 1 and submit_timeout. The fixture now begins its intercepted challenge activity before submission rather than scheduling its first request from the submit handler; polling continues throughout the submit deadline. It still drives the real CLI, Chromium and request interception rather than mocking the verdict. The separate no_post case remains and passes. This change prepares the activity precondition before the short settle window; it changes no product timeout, classification, policy or production code. The evidence proves the required synthetic timeout case, not real Botpoison provider behavior.

### Rejected and current proof evidence

The implementation report's round-3 section identifies the rejected command `bun run framework:verify`, rejected head de4b2d04f7, the three observed failures, current repair 154e44671e and its current green narrow proofs. The exact expanded command, arguments, rejected base/head and failing output are retained in B's merge ending immediately above. Read the kept logs through akrogon log, including the following results:

| Scope | Before repair | Current result |
|---|---|---|
| M1 canonical-handoff case | `implementation/check-m1-repro-1794536951877-1263109.log`: 1 failed case, invalid global artifact root for development-build-verify. | `implementation/check-m1-file-1794537140215-1329021.log`: 298 pass, 0 fail across the complete handoff-schema file. |
| M2 live producer-binding case | `implementation/check-m2-repro-1794536954335-1264038.log`: 1 failed case, obsolete analytics gap expected. | `implementation/check-m2-file-1794537140993-1330012.log`: 23 pass, 0 fail across the complete producer-binding file. |
| M3 / C1-C3 library stage | `implementation/check-verify-1794536144322-730379.log`: submit_timeout case instead returned no_post after 4828.66 ms in the actual merge run. `implementation/check-m3-repro-1-1794536788326-1093938.log` confirms the old isolated suite was already green; it is not represented as a red reproduction. | `implementation/check-m3-green-1794537130518-1317529.log`: current unfiltered library stage, 20 pass, 0 fail, 42 assertions, including submit_timeout at 15334.97 ms and the F8 process-exit regression at 303.79 ms. |

M1/M2's narrow direct-file reproductions use the existing Bun test boundary, not the whole configured merge suite. The current file runs cover their strengthened census and live-binding cases without filters. M3's rerun is the same library-stage command and arguments that failed within the rejected merge: `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/`. No proof command correction was needed; only fixture input/expectation premises changed. The rejected full-run red remains the actual pre-repair evidence for the timing-sensitive case. No product code was repaired in this pass, so no product repair is being accepted on the strength of an isolated run falsely labelled red.

Configured checks are green on the current committed head: `implementation/check-cheap-1794537166349-1331000.log`, read back, all stages complete including typechecks, lint, contracts and scans. The report records akrogon verify green. Current green proof uses the final saved test inputs; the later commit records those inputs and changes no runner settings. No fresh full merge validation is claimed by this check.review pass; the next merge turn owns that integration run.

The repair changes no production library/deploy/blueprint inputs. C4/C5 and C6/C7 retain their earlier accepted proof, with the newly corrected hook tests adding their own current evidence. F1-F8 and A's original findings remain closed. No known-red agreement or new test rerun was needed for this read-only review.

### Test-change and scope judgment

Commit `154e44671e` has three final Test-Change trailers, each naming its exact changed old test path and M1, M2 or M3's observed source. Accepted sources: the structural global-root refusal, the actual newly supplied analytics input, and the merge's observed fixture startup race against the settle window. The changed tests retain their useful outcome assertions except for the explicitly obsolete analytics gap and non-applicable template encoding premise described above. No test file, test case or runner was removed or disabled.

No documented product behavior changed. Opened the unchanged global workspace/validator contract that explains M1. No AREA.md changed, so no changed AREA path listing applies. No locked design, dependency, lesson, runtime validator, package script or production file changed in this repair. No reusable Nit or operator action remains. No covered/paid/live operation or temporary file was created by this review. Worktree status and diff check are clean.

Disposition: merge-red findings M1-M3 closed with current narrow proof and no new repair defect found. Request merge with verdict ready.

## 2026-11-13 — solo merge B, attempt a129c565-2fef-4a6c-a2f6-0cf24455faa1

- Old base: `85abc872344c45dd39b53c6f1c29834a2b80fc63`.
- Prior reviewed head: `154e44671eb99da4423cf0aaae1004fff59abcff`.
- Rebase target: `edbc3b57f5642338a55c20b0cf55867e4b6732a2` (`origin/main`).
- Resolved head: `26dc98dd3b23edfed28efe9253258603111b997f`.

Resolved the deploy test append conflict by retaining main's old-URL cases and this leaf's form-delivery cases, including both closing blocks. Kept both `OLD_URL_CHECK_FAILED` and the two form-delivery halt entries in the error schema, halt enum and quick reference. No existing assertion, fixture or recording changed during conflict resolution.

`git range-diff 85abc872344c45dd39b53c6f1c29834a2b80fc63..154e44671eb99da4423cf0aaae1004fff59abcff edbc3b57f5642338a55c20b0cf55867e4b6732a2..26dc98dd3b23edfed28efe9253258603111b997f` confirms 25 replayed commits. Differences are the preserved main-side context and halt entries.

- `check merge-solo-rebase: 1 implementation/check-merge-solo-rebase-1794540222267-2835178.log` (first append conflict).
- `check merge-solo-continue-1: 1 implementation/check-merge-solo-continue-1-1794540321483-2836304.log` (halt-entry conflicts).
- `check merge-solo-continue-2: 0 implementation/check-merge-solo-continue-2-1794540332305-2836715.log` (rebase complete).
- `check merge-solo-range-diff: 0 implementation/check-merge-solo-range-diff-1794540341441-2837324.log` (read back).
- `check merge-retired-lessons: 0 implementation/check-merge-retired-lessons-1794540341140-2837253.log` (read back, `none`, no removal commit needed).

### Merge verification: M3 remains open

Run: `akrogon verify --attempt a129c565-2fef-4a6c-a2f6-0cf24455faa1`, verify ID `f1282202-bdf9-47f5-9359-44ccaf49045a`. Configured failing command and arguments: `bun run framework:verify`; failing member: `test:form-delivery` (`bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/`). Target `edbc3b57f5642338a55c20b0cf55867e4b6732a2`, tested head `26dc98dd3b23edfed28efe9253258603111b997f`.

M3: the prior repair still does not prove the required submit-timeout case under the full merge workload. The library reports 19 pass, 1 fail. At `verify-form-delivery.test.ts:330`, `c2: a submit still working after the deadline without a POST is a submit_timeout finding` expected `submit_timeout`, received `no_post`, and ended after 4159.31 ms. The fixture starts 200 ms challenge polling at page load, while the verifier settles a no-POST submission after two seconds when Botpoison activity has been quiet for one second. Starting polling earlier did not establish the required continuing activity in this run. A must determine and repair the cause while preserving a concrete proof of criterion 2, rather than relaxing the expected timeout reason.

Read-back evidence: `implementation/check-verify-1794540909416-2837708.log`, failure around lines 9940–9953 (the in-progress capture was consolidated into this final kept log). This is a leaf-added criterion test and its changed fixture, so the no-leaf-cause retry/known-red path does not apply. No merge-seat test expectation correction was made.

Final result: `verify verify: 1 implementation/check-verify-1794540909416-2837708.log`; `verify merge 26dc98dd3b23edfed28efe9253258603111b997f: red`. Final log read through `akrogon log`; M3 is the only test failure. All 609 deploy tests passed. The working tree remains clean at the resolved head. Verdict: return to A through `check.fix`; no push or broadcast.

## 2026-11-13 — check.review B after M3 recurrence repair

Verdict: ready. Rejected/reviewed base `edbc3b57f5642338a55c20b0cf55867e4b6732a2`; rejected head `26dc98dd3b23edfed28efe9253258603111b997f`; current head `de0263e88b035282a589f20e07e70f47357e2693`. Reviewed only the two repair commits after the recorded resolved merge head. This round did not refresh or rebase the branch.

### M3 disposition

Closed with current narrow proof. The repair tracks Botpoison request starts and outstanding requests, and records completion/failure activity. The zero-POST settle branch now requires no outstanding Botpoison request as well as a quiet interval. Other verdict branches and the 15-second submit deadline remain unchanged. Request starts still exclude Botpoison plumbing from delivery POST evidence, and completed/failed requests release the outstanding count. The repaired fixture issues continuous challenge requests rather than serially waiting for replies. Its assertions still demand exit 1 and `submit_timeout`; the independent `no_post` case remains green.

The actual rejected merge is the pre-repair red evidence on the rejected head: `bun run framework:verify`, whose `test:form-delivery` member runs `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/`. `implementation/check-verify-1794540909416-2837708.log`, read back, reports expected `submit_timeout`, received `no_post`, at 4159.31 ms. The implementation report's round-4 section identifies the rejected base/head, this failing output, the two repair commits and current green library proof. The narrow rerun uses the same library-stage command and arguments. No proof-command correction or skipped planned test is involved. The real merge red is accepted as red evidence, without representing any old isolated green run as a reproduction failure.

### Verification read and performed

- A's final post-commit library run: `implementation/check-m3-r2-final-1794541488401-3148828.log`, read in full through `akrogon log`: 20 pass, 0 fail, 42 assertions. Submit timeout took 15260.33 ms, ordinary no-post took 2238.58 ms. SDK/CSP, multiple forms, WebSocket isolation, navigation timeout and caller-exit regressions also pass. Its start follows the final repair commit, confirmed against the lifecycle timings. Earlier repeated runs are supplementary evidence only.
- Configured cheap checks: `implementation/check-cheap-1794541512077-3154512.log`, read through `akrogon log`: exit 0, including both typechecks, lint and contracts. A records `akrogon verify` green on the current committed head.
- B's dependency setup: `check b-r4-setup: 0 implementation/check-b-r4-setup-1794541592426-3166967.log`, read back. Locked install and module ownership check succeeded without changes.
- B reran the deploy gate consumers because their real-CLI input library changed: `bun test --isolate --timeout=60000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'form delivery'`. `check b-r4-deploy-gate: 0 implementation/check-b-r4-deploy-gate-1794541601103-3167084.log`, read in full: 20 pass, 0 fail, 53 assertions. This includes all three real CLI seams, halt ordering, missing-dist and scope skips. The filter is the already established C4/C5 proof scope, not a change to the configured runner.

C1-C3 have current library evidence, C4-C5 have current consumer evidence, and unchanged C6-C7 retain their accepted text/contract evidence. F1-F8 and M1-M2 remain closed. This review does not claim a new full merge-suite pass; merge must exercise the repaired head under integration load.

### Test-Change trailers

`check b-r4-test-trailers: 0 implementation/check-b-r4-test-trailers-1794541622655-3168292.log` lists every trailer in `edbc3b57f5642338a55c20b0cf55867e4b6732a2..HEAD`; read back through `akrogon log`. Earlier sources remain accepted as previously reviewed. The current range contains:

| Commit | Changed test and source |
|---|---|
| `63e1b18edd` | Library fixture, actual M3 recurrence in rejected merge log. Continuous activity preserves criterion 2's timeout assertion. |
| `26dc98dd3b` | Handoff census M1 structural global root, producer bindings M2 criterion 6 supplied analytics input, library M3 observed early settle. |
| `759c6e0d7f` | Library F7, plan D1 exit 1 contract. |
| `4657aee6d8` | Library F8, production caller retained by watchdog timers. |
| `32535a22c4` | Library F6 criterion 2 timeout cases and deploy F1/F2 default-path/order evidence. |
| `4b444babca` | Deploy F5, real EmDash review path and criterion 5 exclusion. |
| `51d07916fb` | Library review-A F3, assets-only build falsely passing. |
| `c463ea4c06` | Library F4, reachable WebSocket escape against criterion 3. |
| `0686b76232` | Library F3/review-A F2, per-form POST evidence leakage. |
| `a4b6b57515` | Library CLI-path lint output, no assertion change. |
| `20ef866103` | Deploy design D7 passing fake for existing callers, real CLI cases retained. |
| `61a16a0e1e` | Deploy real-check fixture's observed unfillable result, submit button added. |
| `846e081c0e` | Deploy saved real spawn, so spawn stubs do not replace the CLI. |
| `93258b26a4` | Deploy criterion 4/5 cases added, no existing expectation changed. |

Library path: `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts`. Deploy path: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. M1/M2 paths: `.claude/hooks/tests/validate-handoff-schema.test.ts` and `.claude/hooks/tests/producer-consumer-bindings.test.ts`. The new trailer names its exact library test path and cites the actual rejected run. No assertion is relaxed, no test or runner is removed or disabled.

No documented external behavior changed by this repair. Opened the CLI contract at the library's entry point and the unchanged deploy gate contract in dev-cf-workers-deploy/SKILL.md. No AREA.md changed. No new defect, reusable Nit or operator action found. No live/paid operation, code edit, commit or temporary artifact was created by this review. Request merge with verdict ready.

## 2026-11-13 — merge wake=red, attempt 4ff51c72-1370-4f61-bbae-1eae5d15cb10

Applied target/base: `edbc3b57f5642338a55c20b0cf55867e4b6732a2`. Recorded top and tested head: `de0263e88b035282a589f20e07e70f47357e2693`. Worktree is clean at that top. No fetch, rebase or code change.

Command-owned verify `47517cd5-e02c-4eb8-8506-8664a3dc8010` failed `bun run framework:verify`. Kept result: `verify verify: 1 implementation/check-verify-1794542190357-3171812.log`, read through `akrogon log`. Cheap checks passed; all 20 library tests passed, including submit_timeout at 16679.95 ms. M3's formerly failing outcome passed under this actual full merge workload.

The failing member is `test:motion-probe`: `bun .claude/skills/test-audit-design-impeccable/test/motion-probe/run.js && bun test --isolate --timeout=150000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe-visibility.test.ts`. Its first command failed the real Playwright title `reveal: data-animate below the fold becomes visible after scroll` at motion-probe.spec.ts:90: expected reduced-motion visibility `true`, received `false`. Runner summary: 1 failed, 11 did not run. The command ended by its own test verdict, not a killed process. The second command after `&&` did not run.

The leaf changes neither the motion-probe implementation/test/fixture nor its browser helpers. Its package change only adds the independent form-delivery suite. Diff and failure trace show no plausible functional cause in this leaf. Apply the unchanged-head retry rule: `akrogon verify --attempt 4ff51c72-1370-4f61-bbae-1eae5d15cb10`. No known-red agreement or successful retry is claimed yet.

Unchanged-head retry `e1bef0f0-9364-4501-be9b-1413aa2476f3` also ended red: `verify verify: 1 implementation/check-verify-1794542805558-3463878.log`, read back. The original motion-probe failure is inconsistent: all 12 browser assertions and the probe comparisons passed on retry. All 20 form-delivery tests passed again, including submit_timeout at 17004.49 ms.

This retry failed a different unchanged member, `test:satellite-update-discard`, command `bun test --isolate ./.claude/skills/admin-satellite-discard/test/`. Real title: `discard restart states > a corrupted staged T is rebuilt and the run finishes clean`. Bun reported a 5000 ms test timeout (5071.46 ms), killed one dangling child, then recorded expected child exit 0, actual -1 at restart.test.ts:94. Its own runner summary completed: 51 pass, 1 fail, 1 error. This member ended by its runner verdict, so the test timeout itself does not exclude it from the known-red comparison. No cause in this leaf's diff was found in that CLI, fixture, rebuild or restart path. Run the required known-red comparison on the unchanged tested head.

### Final disposition: M4 blocks merge verification

`akrogon verify --attempt 4ff51c72-1370-4f61-bbae-1eae5d15cb10 --known-red` exited 1 and printed `verify known-red de0263e88b035282a589f20e07e70f47357e2693: fail`. The installed verifier reused the existing completed red head and skipped a fresh base run because the exact merge-base tree already has a whole-green merge receipt. Base receipt `17ead84b-11db-4d2c-be55-174d3e85b86e` is for `edbc3b57f5642338a55c20b0cf55867e4b6732a2`, command `bun run framework:verify`, exit 0. Its kept log `/home/ivan/Work/infra/tamdoma/framework/issues/open/label-lines/label-lines/implementation/check-verify-1794540161583-2535170.log` was read through `akrogon log`: motion-probe's 12 browser cases and probe comparisons passed, and the exact corrupted-staging restart case passed in 344.23 ms with 52/52 discard tests passing. Both verify stages finished exit 0. A green base cannot cover this red head. No known-red agreement and no base-red intake filing are warranted.

M4: the current merge verification is blocked by `discard restart states > a corrupted staged T is rebuilt and the run finishes clean`, whose local rebuild exceeded Bun's five-second case timeout in the unchanged-head retry. Source: the mandatory full merge command's actual runner result, not an inferred product failure. Consequence: no green or covered merge receipt for the tested head. Required repair investigation is the narrow failed command `bun test --isolate ./.claude/skills/admin-satellite-discard/test/` through run-check, using the recorded head/base and failure above. Do not rerun the whole merge suite outside `akrogon verify`, or relax the form-delivery timeout assertion, which now passes. The prior motion-probe failure is inconsistent, not an outstanding product repair claim.

Attempt `4ff51c72-1370-4f61-bbae-1eae5d15cb10`, target `edbc3b57f5642338a55c20b0cf55867e4b6732a2`, unchanged tested head `de0263e88b035282a589f20e07e70f47357e2693`: return to A through check.fix under the merge skill's failing-known-red ending. No source or test change was made in this merge pass. No push or broadcast occurred.

## 2026-11-13 — check.review B after M4 repair

Verdict: ready. Base `edbc3b57f5642338a55c20b0cf55867e4b6732a2`; rejected head `de0263e88b035282a589f20e07e70f47357e2693`; reviewed head `f6e5cfd0cd1a124f77c3f2813dc560005578c1fc`. Reviewed only the one repair commit after the rejected head. No branch refresh or conflict resolution occurred.

M4 is closed as a test time-budget correction. The sole code diff adds `30_000` to the corrupted-staging restart case in `.claude/skills/admin-satellite-discard/test/restart.test.ts`. The merge's observed 5071.46 ms case timeout is a real source for changing the implicit five-second test budget. No five-second product requirement exists in the discard contract. The test still invokes the real CLI and asserts exit 0, restored snapshot hash, cleared temporary staging, preserved maintenance, reconciled ledger and removed review envelope. Its cleanup, all assertions and fixtures are unchanged. A finite longer case budget neither skips the case nor changes the configured runner. No product repair or proof-command correction is involved.

The implementation report's round-5 section records rejected base/head, the merge command's failing output and log, unchanged-head isolated reproduction attempts, the corrected head and green rerun. The precise failed merge command `bun run framework:verify`, its narrow member `bun test --isolate ./.claude/skills/admin-satellite-discard/test/`, and full rejected SHAs remain in the preceding merge entry. A's narrow rerun uses that same member command and arguments on the same base and corrected head. Its three old-head isolated passes are not labelled red evidence; the actual merge run supplies the observed pre-repair timeout.

Evidence read through `akrogon log`:

- Rejected merge: `implementation/check-verify-1794542805558-3463878.log` reports the five-second timeout, expected child exit 0, received -1, and runner completion with 51 pass/1 fail. No known-red agreement was granted.
- Old-head isolated attempt: `implementation/check-m4-repro-1-1794542902296-3763039.log` completes 52 pass/0 fail. Consistent with the report's load-dependent diagnosis.
- Corrected complete discard suite: `implementation/check-m4-green-1794542945699-3767778.log`, read in full, completes 52 pass/0 fail with 330 assertions. The file was last saved at 04:08:54.953 UTC, before this run began at 04:08:57.147 UTC; the following commit records the same one-line change. This is current saved-input evidence.
- Configured checks: `implementation/check-cheap-1794542969522-3769265.log`, exit 0. Current leaf receipt `fc26becb-aa85-4f70-97ca-5962f5b790ac` binds that successful check, setup and completed run to `f6e5cfd0cd1a124f77c3f2813dc560005578c1fc`.

Listed and inspected `Test-Change:` trailers over `edbc3b57f5642338a55c20b0cf55867e4b6732a2..HEAD`. All entries listed in the prior check.review remain unchanged and retain their earlier source judgments. The added trailer is:

`Test-Change: .claude/skills/admin-satellite-discard/test/restart.test.ts merge-red M4 (check-verify-1794542805558): the case exceeds Bun's 5s default under full merge-suite load — it cpSyncs a snapshot tree, runs the real discard CLI and asserts end state; the whole file needs ~8.5s. Explicit 30s case timeout, no assertion or product change`

Accepted on the observed individual-case timeout; the whole-file runtime alone would not justify a case timeout. No old assertion, fixture, recording, case or runner has been removed or disabled.

No documented behavior changed. Opened the unchanged admin-satellite-discard/SKILL.md restore/reconcile contract and traced the case's real CLI and end-state assertions. No AREA.md changed. No product or done-criterion proof inputs changed in this repair, so C1-C7 retain their accepted evidence. M3 also passed under both actual preceding full merge runs. F1-F8 and M1-M3 remain closed. No new defect, retained Nit, operator action or missing current proof found. No live/paid operation, source edit, commit or temporary artifact was created by this review. No unnecessary rerun or full merge suite was launched. The next merge turn owns full integration verification of the new head.

Request merge with verdict ready.
