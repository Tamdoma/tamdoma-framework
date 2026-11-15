# Review B: dataforseo-commands

Date: 2026-11-14. Phase: check.review. Verdict: **fix**.

Base: `2c02bf12b59521c2181ff37446ea483545cf535a`.
Reviewed head: `a4084b932f0471d2c8a2c46c504eb96cfa5b22a5`.
Implementation report's head: `008611753146bdadea1da1d347cd2ef069f66eaf`. The later commit is empty, so the recorded green runs cover the current source, tests and fixtures.

Reviewed the authoritative brief, design, plan, readiness grants, implementation report, complete changed surface, integration contract/add-integration docs, affected README and relevant runner/profile plumbing. Did not read the peer review or contact the peer. No AREA.md changes or lesson removals occur in this diff. No new reusable Nit is held.

## Fixes

### F1: Task inputs leak credentials into manifests and errors

Location: `integrations/dataforseo/shared.ts:283`, `:297`, `:323`, `:348`.

Source: a caller supplies its account email as a search keyword, or an identifying email in the documented `tag` field. This is accepted endpoint input. The [SERP request contract](https://docs.dataforseo.com/v3/serp/google/organic/live/advanced/) permits caller-defined tags and echoes them in response data. Trace: input JSON -> task object -> initial manifest and every subsequent manifest; request JSON -> `DataforseoApiError.requestBody`; failed-task label -> final batch error. These strings bypass `scrubSecrets`.

Consequence today: the login is written before the first request, survives in the final manifest, and is present in serialized account-wide errors. A Basic header supplied in a tag also survives in the error request body. Scrubbing the saved response does not protect these other outputs.

Criterion: C9 and plan D12 require every manifest and error field to be scrubbed. Existing redaction tests put sentinels only in the response and miss the request-side sinks.

Evidence: `check review-B-scenarios: 0 implementation/check-review-B-scenarios-1794691561427-1862825.log`. The `input-secrets` scenario reports initial/final manifest login leaks and error login/header leaks, all `true`, using fake credentials and a test-runtime response. No real credentials or network calls were used.

Required repair: scrub every serialization and diagnostic sink, including the initial manifest, requestBody and task labels, while preserving the original task sent to the endpoint. Add a failing reproduction at the command boundary.

### F2: Retried unanswered attempts disappear from the saved cost record

Location: `integrations/dataforseo/shared.ts:310`, `:397`, `:407`, `:511`.

Source: the network-error-then-success sequence explicitly required by C5. `recordAttempt(null)` changes only totals and an in-memory counter, then the loop waits and retries without persisting an attempt. A successful retry overwrites the task row with the final numeric cost.

Consequence today: two requests leave one answered row with cost 0.002 and no `cost: null` attempt record. The lower-bound marker survives, but the number, identity and status of unanswered attempts do not. The cap estimate cannot be audited from the manifest, and interruption during a retry wait loses even the updated totals.

Criterion: C5 requires an attempt without an answer to be recorded with `cost: null`; design items 3/8 and plan D7/D10 require cost evidence as responses settle.

Evidence: `check review-B-scenarios: 0 implementation/check-review-B-scenarios-1794691561427-1862825.log`. `network-then-success` makes two simulated attempts, then saves one answered row, no null-cost attempt, and lower-bound totals. The existing retry tests check call counts and the terminal row, so they pass despite this loss.

Required repair: persist each attempt and its cost before retrying, retaining unanswered attempts after later success. Keep their existing contribution to the cap calculation.

### F3: Early batch stops leave unfinished rows and omit failed-task names

Location: `integrations/dataforseo/shared.ts:342`, `:525`, `:535`, `:542`.

Source: C5's real account-wide HTTP 402 condition and its every-task-same-failure condition. Each breaks the outer loop without settling unstarted rows. The specialized error bypasses the final error containing `failures`.

Consequence today: an HTTP 402 on the first of three tasks leaves states `[failed, pending, pending]` and prints only `dataforseo account-wide failure: http 402`. Repeated 40501 failures leave `[failed, failed, pending]` and an error naming only the status code. Neither error names the failed keyword. A persisted final manifest still describes work as pending after the process has exited. Cost-cap termination has the same pending-row path for rows after the capped task.

Criterion: C5 requires a non-zero exit naming failed tasks. Plan D11 requires final manifests to include the skipped tasks. Design item 3 and README promise failed-task names.

Evidence: `check review-B-scenarios: 0 implementation/check-review-B-scenarios-1794691561427-1862825.log`, `account-stop` and `identical-stop`, each with `names_failed_task: false` and the states above.

Required repair: finalize unstarted tasks as skipped with the stop reason and include scrubbed failed-task identifiers in every early-stop error, preserving typed error context.

### F4: Concurrent invocations overwrite an existing raw answer

Location: `integrations/dataforseo/shared.ts:357`, `:519`.

Source: two invocations of the documented paid command use the same task and existing `--out`, such as a duplicated resume of one run. Both pass the existence check before either network response arrives. The first writes its answer. The second uses ordinary writeFile and replaces it.

Consequence today: another invocation's paid evidence changes after being saved, and both invocations report a fresh answer. Unique manifest names do not protect the shared answer filename.

Contract: binding design item 5 explicitly forbids overwriting raw answers or another invocation's files. C4 establishes immutable existing evidence during reuse.

Evidence: `check review-B-no-overwrite: 0 implementation/check-review-B-no-overwrite-1794691647555-1865210.log`. Two actual command handlers run against the same output folder, with test-runtime responses released in order. Output: `network_calls: 2`, `existing_answer_changed: true`, `manifests: 2`. The second representative response differs in its ordinary response time field. This traces a real caller concurrency path, not a hash collision or invented API shape.

Required repair: make answer creation refuse replacement at the write itself and handle the competing invocation explicitly. Add the fail-before/pass-after concurrency reproduction.

### F5: The timeout proof accepts an already-aborted request signal

Location: `integrations/tests/dataforseo.test.ts:486` through `:512`.

Criterion scenario: C7 requires a request lasting beyond 260 seconds to complete without command abortion. The current fake fetch waits 100 milliseconds and ignores `init.signal`. Advancing `runtime.now` affects manifest timestamps, not AbortSignal's timer. Native signals have no numeric `timeout` property, so the conditional timeout assertion is skipped.

Consequence today: the named proof passes with a signal already aborted before dispatch. The separate constant assertion checks an exported number, but does not verify the timeout wired to the request. Production currently passes 300000 to AbortSignal.timeout; this finding is the missing functional proof, not a claim that the current timeout is too short.

Evidence: `check review-B-timeout-proof-corrected: 0 implementation/check-review-B-timeout-proof-corrected-1794691619734-1863786.log`. A temporary preload makes AbortSignal.timeout return an already-aborted signal. The unchanged named C7 test still passes, with one assertion. The follow-up `check review-B-timeout-all-cases: 0 implementation/check-review-B-timeout-all-cases-1794691824723-1871606.log` runs the entire unchanged file under that same already-aborted signal: all 45 cases pass, including the constant assertion. The [endpoint documentation](https://docs.dataforseo.com/v3/serp/google/organic/live/advanced/) confirms the 260-second upper turnaround time for resolve_goto_urls.

Required repair: use the existing test runner/runtime seam to prove the timeout actually applied to fetch and make an early-abort deliberate break fail. This is an existing-proof case correction for A, not missing proof machinery.

### F6: Live capture and deliberate-break evidence is missing

Location: authoritative `implementation/report.md`, plan's deliberate-break table and the leaf's implementation logs/timing records.

Criterion scenario: C2 requires each paid endpoint to run once through the live command, with committed recordings, date and capture command. The report claims three paid launches totaling $0.00755 plus doctor/locations. It does not link retained live command output or manifests, list exact per-endpoint capture commands and inputs, or retain their request/manifest cost observations. The combined command `... serp/content-parsing/business-info/locations` is not an executable capture command.

Live audit: implementation `check_start` names in `issues/timings.jsonl` are only `env-index-green`, `integrations-verify`, `setup`, `cheap`, `test-integrations`. There are no implementation live capture check logs. Thus five claimed live operations have no run-check receipt and the paid launch count cannot be reconciled with the required logs/timings. The three recordings do contain success task IDs and costs of 0.002, 0.00015 and 0.0054, but those files alone do not prove invocation through the shipped command or the accompanying manifests.

The plan also claims observed deliberate-break results for refusals/reuse/retry/cap/redaction. The retained criterion-red logs stop before running those assertions: one cannot load js-yaml, the other cannot import the not-yet-created integration. The env-index red is genuine; the other claimed breaks have no retained evidence. F5 demonstrates why actual deliberate-break evidence matters here.

Consequence today: replay success is established, but the required live command/cost proof and claimed negative-proof sensitivity remain unverified. `Unverified criteria: none` overstates the evidence. This blocks C2 and the design's deliberate-break requirement, plus the lifecycle grant-count audit rule.

Required repair: recover authentic capture commands, task inputs, manifests and retained command evidence, and reconcile every paid launch/count/cost. Where a fresh proof is necessary, run it only in implementation/repair through run-check under the existing grant after establishing its remaining spend. Record actual deliberate-break evidence with the same cases and observable outcomes. No live call was launched during this review.

## Verification evidence

Existing output was read back with `akrogon log`:

- `implementation/check-test-integrations-1794691405632-1854581.log`: 607 pass, 0 fail, including all 45 DataForSEO cases, after the latest test/fixture change. This is the configured isolated integration runner, which runs all planned cases.
- `implementation/check-env-index-green-1794691373667-1844089.log`: secret-env index self-test and verifier pass.
- `implementation/check-integrations-verify-1794691373867-1844176.log`: integrations ok.
- `implementation/check-cheap-1794691399249-1844360.log`: configured cheap check completed successfully, matching the implementation report's green verify. No configured check was rerun because the source is unchanged and that evidence is current.
- `implementation/check-dataforseo-criterion-tests-plan-red-1794690832637-1779825.log`: dependency import failure, not a deliberate behavior break.
- `implementation/check-dataforseo-tests-plan-red-1794690835131-1780041.log`: missing integration module, not a deliberate behavior break.

Review diagnostics kept through run-check and read back with akrogon log:

- `check review-B-scenarios: 0 implementation/check-review-B-scenarios-1794691561427-1862825.log`: F1-F3 observations.
- `check review-B-no-overwrite: 0 implementation/check-review-B-no-overwrite-1794691647555-1865210.log`: F4 observation.
- `check review-B-timeout-proof-corrected: 0 implementation/check-review-B-timeout-proof-corrected-1794691619734-1863786.log`: F5 sensitivity diagnostic. This filtered run is not substituted for the full planned suite.
- `check review-B-timeout-all-cases: 0 implementation/check-review-B-timeout-all-cases-1794691824723-1871606.log`: all 45 current DataForSEO cases pass with every request signal already aborted.
- `check review-B-timeout-proof: 1 implementation/check-review-B-timeout-proof-1794691605554-1863555.log`: my first diagnostic placed --preload before the Bun test subcommand, so Bun treated test as a script and ran no test. Corrected to `bun test --preload <temporary-file> ...` in the next diagnostic. This is an invalid diagnostic invocation, not a product failure or a known-red classification.

All diagnostic scripts and output fixtures were temporary and deleted on exit. Every diagnostic used fake credentials and the test runtime. Review B launched zero covered live/paid operations and changed no product, test or documentation file. No abandoned run is present: each review run printed a completed check line.

## Test-Change trailers

Path rule inspected at `/home/ivan/Work/infra/akrogon/src/test-files.ts`: tests and fixtures in this diff match it. Trailers in base..HEAD:

1. `3cd76d249c`: `integrations/tests/dataforseo.test.ts` removes routeByEndpoint and manifestFilesAll as unused. Accepted: neither helper was called or asserted, and no case was removed.
2. `65e794469a`: `integrations/tests/dataforseo.test.ts` cites retry-cap 0.003 -> 0.005, raw-body assertion correction, deterministic occupied-manifest inputs and a valid business-info task. Accepted in substance: the recorded SERP cost is 0.002, so cap 0.003 prevents the second task's first attempt; C1 requires the balance to be returned, so its numeric JSON substring cannot be forbidden; the occupied name must match the injected clock/nonce; and the out refusal must actually omit out on a valid endpoint task. Same cases remain. Their missing deliberate-break evidence is covered by F6.
3. `0086117531`: `integrations/tests/dataforseo.test.ts` cites live user_data nesting, wrapped locations result and response login injection moved to google.com. Accepted: DataForSEO envelopes place results under tasks; the locations recording has that actual structure; the recorded SERP body contains google.com, and the old replacement string was absent. These changes preserve each intended outcome rather than weaken it. Captured user_data evidence is subject to F6.
4. `a4084b932f`: `integrations/tests/dataforseo.test.ts` cites criterion tests and the above corrections. Four additional trailers cite `integrations/tests/fixtures/dataforseo/{serp-live,content-parsing-live,business-info-live,locations-us}.json`, their endpoint, date and claimed capture. This is an empty metadata commit. Those fixture paths were new at their introduction, with no old expectation to preserve. Source/capture completeness remains F6. The shell-expanded `/bin/bash.002`, `/bin/bash.00015`, `/bin/bash.0054` text is not used as cost evidence; the actual JSON costs are read directly.

No planned case or runner configuration was skipped or disabled. The use of `bun test --isolate ./integrations/` matches package.json's integration runner and includes all planned DataForSEO tests, but a claimed proof-command correction still lacks the deliberate-break equivalence evidence noted in F6. No proof is accepted from a run predating its latest test/helper/fixture edit.

## Documentation and plan judgment

The new README describes the changed command behavior and was opened directly. Its promises of immutable evidence, credential-free outputs and failed-task names are violated by F1/F3/F4. Existing integration-contract/add-integration/index docs need no edit for auto-discovered integrations. The credential declarations, doctor tolerance, command registry, no public sandbox, allowed-field/refusal surface, fingerprint endpoint separation and env-example block fit the agreed integration shape. Sequential execution is within the binding under-10 concurrency constraint, despite the plan's unused four-worker constant proposal.

No Operator actions are open in this review. The dashboard daily limit and consumer project credentials remain explicitly excluded operator/consumer work, not leaf Fixes.

Verdict: **fix**. Requested next phase: **check.repair**.

## check.repair 2026-11-14

Starting head: `a4084b932f0471d2c8a2c46c504eb96cfa5b22a5`. Both initial reviews read. References below use B-F1 through B-F6 for this file and A-F1 for review-A.md. Repairing B-F1/B-F2/B-F3/B-F4 and A-F1 with one regression test and separate test/fix commits per finding. Existing planned replay proofs will validate the repairs. No covered live operations are planned in this pass.

### Handed to A

- B-F5: C7 needs a corrected existing timeout proof case in the Bun test/runtime seam. Changing an existing test expectation and supplying its deliberate-break evidence belongs to A.
- B-F6: C2 and the design refusal proof need missing capture/recording/provenance and deliberate-break evidence using the existing CLI and Bun runner. This is missing proof content, not missing machinery. Recover/reconcile prior paid launches before any fresh capture under the existing grant.

### Completed repairs

Final repair head: `e98241663e8ffbf4397eeffd2ced4b0c78eb957f`. Each item has one committed reproduction test, shown red before its product fix, followed by its own product-fix commit. No existing assertion or fixture was changed. Each test commit ends with a Test-Change trailer naming the test path, finding and actual source.

#### B-F1

Test `dc31e5b685`; fix `9e1d0d223c`. Task inputs remain unchanged on the wire. A single manifest serializer, scrubbed requestBody and scrubbed task labels protect initial/final manifests and error diagnostics.

- `check repair-B-F1-red: 1 implementation/check-repair-B-F1-red-1794691982847-1876833.log`: the reproduction fails on the pre-fix product.
- `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1794691994189-1877162.log`: the reproduction passes after repair.
- `check repair-B-F1-planned: 0 implementation/check-repair-B-F1-planned-1794691999724-1877361.log`: the unchanged planned command `bun test ./integrations/tests/dataforseo.test.ts` passes all 46 cases, including the original cases authored by A, on that fix commit.

#### B-F2

Test `533efe6994`; fix `6e1f0f2c62`. Each row now keeps attempts with time, cost and HTTP/task/network context. Each attempt and the totals are persisted before a retry wait. A later success retains prior null-cost attempts and cap accounting.

- `check repair-B-F2-red: 1 implementation/check-repair-B-F2-red-1794692023288-1877824.log`: the reproduction fails on the pre-fix product.
- `check repair-B-F2-green: 0 implementation/check-repair-B-F2-green-1794692040885-1878201.log`: the reproduction passes after repair.
- `check repair-B-F2-planned: 0 implementation/check-repair-B-F2-planned-1794692044863-1878337.log`: the unchanged planned command `bun test ./integrations/tests/dataforseo.test.ts` passes all 47 cases, including the original cases authored by A, on that fix commit.

#### B-F3

Test `b704f126a9`; fix `ff9e0c111d`. Account-wide, identical-failure and cost stops settle every unstarted row as skipped. Errors retain their original type and API/cap fields while naming failed or capped tasks. Existing exception handling marks a dispatched pending row failed.

- `check repair-B-F3-red: 1 implementation/check-repair-B-F3-red-1794692066286-1878851.log`: the reproduction fails on the pre-fix product.
- `check repair-B-F3-green: 0 implementation/check-repair-B-F3-green-1794692077345-1879126.log`: the reproduction passes after repair.
- `check repair-B-F3-planned: 0 implementation/check-repair-B-F3-planned-1794692080696-1879253.log`: the unchanged planned command `bun test ./integrations/tests/dataforseo.test.ts` passes all 48 cases, including the original cases authored by A, on that fix commit.

#### B-F4

Test `4b99428446`; fix `6859b87b7e`. Exclusive creation prevents raw-answer replacement. Answered/file state is set only after a successful write. A losing concurrent paid attempt is failed and its cost stays recorded. The same check-then-write mechanism was found at initial manifest creation and removed there with an exclusive create; manifest rewrites remain atomic.

- `check repair-B-F4-red: 1 implementation/check-repair-B-F4-red-1794692144069-1880337.log`: the reproduction fails on the pre-fix product.
- `check repair-B-F4-green: 0 implementation/check-repair-B-F4-green-1794692163728-1880710.log`: the reproduction passes after repair.
- `check repair-B-F4-planned: 0 implementation/check-repair-B-F4-planned-1794692166906-1880928.log`: the unchanged planned command `bun test ./integrations/tests/dataforseo.test.ts` passes all 49 cases, including the original cases authored by A, on that fix commit.

#### A-F1

Test `d708da52b4`; fix `e98241663e`. Locations parses once and validates the envelope with the already-installed Ajv. HTTP failures, invalid JSON/envelopes and non-success top/task statuses raise DataforseoApiError with scrubbed URL/body and status context before any answer is saved. Success remains a free raw location-list recording.

- `check repair-A-F1-red: 1 implementation/check-repair-A-F1-red-1794692252336-1882147.log`: the reproduction fails on the pre-fix product.
- `check repair-A-F1-green: 0 implementation/check-repair-A-F1-green-1794692276846-1882663.log`: the reproduction passes after repair.
- `check repair-A-F1-planned: 0 implementation/check-repair-A-F1-planned-1794692312381-1883300.log`: the unchanged planned command `bun test ./integrations/tests/dataforseo.test.ts` passes all 50 cases, including the original cases authored by A, on that fix commit.

### Final verification and proof scope

All cited logs were read back through `akrogon log`. Final runs use committed head `e98241663e`:

- `check repair-A-F1-planned: 0 implementation/check-repair-A-F1-planned-1794692312381-1883300.log`: exact planned file command, **50 pass, 0 fail**. This is the current replay proof for C1-C10's existing cases, plus all five red-first bug reproductions. It does not resolve the proof gaps B-F5/B-F6.
- `check repair-final-integrations: 0 implementation/check-repair-final-integrations-1794692336525-1887052.log`: configured isolated integration runner, **612 pass, 0 fail** across 25 files, including all 50 DataForSEO cases.
- `check repair-final-contract: 0 implementation/check-repair-final-contract-1794692334742-1887053.log`: `bun run integrations:verify`, **integrations: ok**.
- `check repair-final-static: 0 implementation/check-repair-final-static-1794692335220-1887054.log`: strict TypeScript check of the integration entrypoint and changed-surface lint, **no errors**. Lint uses diagnostic-level=error for concise output; this does not suppress error failures or change repository configuration. Earlier `check repair-scope-static: 0 implementation/check-repair-scope-static-1794692299332-1883033.log` also passed and reported warning-level diagnostics, largely existing non-null assertions. No unrelated lint cleanup was made.

The root env example, integration config, credential names, dependencies and lockfile are unchanged during repair. The original env-index green proof remains applicable, and the original exact env-block case also passes on this head. Shared paid-engine and GET-helper changes triggered the complete planned replay file plus the contract/isolated integration runs above. No provider request path, payload shape, host, timeout, credentials or paid task input changed, so the existing endpoint recordings remain valid replay inputs. Missing original live capture evidence remains with A under B-F6 rather than being reported as passed here.

No configured cheap/merge check was launched in this check.fix handoff, as required by the repair workflow. The new committed head will require the normal configured verification before merge. Every repair run printed a completed check line. Red runs are intentional reproductions caused by this leaf's reviewed defects, not unrelated or known-red failures. There are no abandoned runs to recover.

### Other review items and boundaries

A-N2's answered-before-write concern is removed by B-F4's write-before-answered order, exercised by the losing writer's failed manifest. A-N3 is covered by B-F1. A-N5's failure mislabel is removed by A-F1. A-N1's sequential execution remains within the binding under-10 limit. No broader retry or country-path feature was added for A's remaining Nits.

The earlier artifacts' claimed prior paid spend is $0.00755, with the evidence reconciliation still open under B-F6. This repair added **zero live operations and zero paid spend**. No grant count was consumed or widened. No operator-only action arose, and no secret env file was opened or changed. No product docs, plan, design, dependency files or committed recordings were changed. No temporary helpers were created in this pass.

B-F5 and B-F6 remain under Handed to A above. No proof machinery is missing, no operator action is open, and every doable product Fix from both initial reviews has been repaired. Requested next phase: **check.fix**, slot A.

## Re-check after check.fix, 2026-11-14

Verdict: **fix**. Only **B-F6 remains open**. No new product defect is added.

Prior reviewed base: `2c02bf12b59521c2181ff37446ea483545cf535a`. Prior reviewed head: `a4084b932f0471d2c8a2c46c504eb96cfa5b22a5`. B repair handoff: `e98241663e8ffbf4397eeffd2ced4b0c78eb957f`. Current base remains `2c02bf12b59521c2181ff37446ea483545cf535a`; reviewed head: `604078027f460c6a346ef06cd7cde7af542b54bc`.

The report says check.fix refreshed the branch. I computed the required range-diff myself:

`git range-diff 2c02bf12b59521c2181ff37446ea483545cf535a..a4084b932f0471d2c8a2c46c504eb96cfa5b22a5 2c02bf12b59521c2181ff37446ea483545cf535a..604078027f460c6a346ef06cd7cde7af542b54bc`

`check recheck-range-diff: 0 implementation/check-recheck-range-diff-1794692751838-1909169.log`, read back with akrogon log: all six original commits unchanged, the ten B repair commits added unchanged, and A's one test correction added. No main commit or conflict resolution entered the repair scope. Source review is limited to those added repairs and confirmation of the previous findings.

### Finding disposition

- B-F1, B-F2, B-F3 and B-F4 remain repaired. A's diff does not change their product code or reproduction expectations. The latest complete integration run includes those reproductions green.
- A-F1 remains repaired, with the locations live re-proof passing the new envelope validation and the regression case green.
- B-F5 is **resolved** by `604078027f`. The existing C7 case now observes the timeout actually passed to AbortSignal.timeout, requires the 300000 ms bound, checks that the delayed request signal is not aborted and restores the original function in finally. The shared fake fetch honors a pre-aborted signal. The removed fake clock/optional timeout-property assertion could not prove this outcome. This is an equivalent correction of the same C7 case, not a weakened acceptance result. `check checkfix-C7-abort-break: 1 implementation/check-checkfix-C7-abort-break-1794692613232-1892895.log` now fails the C7 case with a network-aborted task, while the later complete integration run is green.
- B-F6 is **partially repaired but remains blocking** for the two concrete gaps below. Existing capture/recording recovery and the valid deliberate breaks are accepted. These are outstanding parts of the original evidence finding, not new scope.

### B-F6 still open: capture commands and the extra live C3 attempt

**Capture commands:** C2 and the design's recorded-output rule require the recordings' capture command as well as their date. The repair report now names input/output directories and receipt labels, and live-capture preserves task inputs and manifests, but no executable per-endpoint capture invocation is recorded. The Commands run section still has `... dataforseo serp/content-parsing/business-info/locations`. The capture receipts contain result JSON, not their launch command/arguments. The plan's generic examples are planned commands, not a record of which command produced each recording. This is the same missing capture-command provenance explicitly requested in B-F6. Record the actual command/flags and map it to each recording, manifest and receipt. Recover the already-executed commands rather than spending on another capture just to add metadata.

**Uncounted live attempt introduced during check.fix:** `implementation/check-break-C3-field-1794692657150-1894208.log` records a live HTTP 401 response after the allowed-field guard was temporarily disabled. The existing negative case does not install the test runtime. Tracing it on this head: the filtered unknown-field case calls serp(makeCtx(...)) -> getDataforseoRuntime defaults to real fetch -> the live API host with the synthetic sentinel credential pair. The log shows `dataforseo account-wide failure: http 401`, rather than a mocked response or a no-network observation. This was a separate POST to the paid SERP endpoint in addition to the six successful account requests in the recovered manifests.

The report's six-launch reconciliation and $0.0151 known-cost sum omit this attempted live operation. The log has no response cost. This does not prove an extra charge to the operator account, and I am not claiming one: the identity was the synthetic test pair, not the configured account pair. It does require a separate audit entry naming the synthetic identity, endpoint, HTTP 401 outcome and unknown/no-recorded response cost, with the grant's prescribed unanswered-attempt accounting where applicable. The report must distinguish the six successful account calls from the additional live attempt. This is the lifecycle rule that a launch/count mismatch is a Fix even when the expected paid outcome was not reached.

Before re-running C3's deliberate break, install the existing test runtime at that negative test's network boundary, record attempted dispatches and make the break red without contacting the live host. Re-run the affected existing suite after this test/helper correction. This uses the current Bun runner and runtime seam, so no machinery is missing and no new live authorization is needed. Do not replay the accidental live request.

### Accepted evidence and audit

Every cited existing log was read with akrogon log:

- `implementation/check-live-serp-2-1794692636266-1893393.log`, `check-live-parsing-2-1794692641467-1893546.log`, `check-live-business-2-1794692645341-1893649.log`: successful command results, answered=1, reused=0, non-zero costs 0.002/0.00015/0.0054 and manifest/fingerprint names matching recovered evidence.
- `implementation/check-live-locations-2-1794692649837-1893869.log`: locations success at cost 0. `implementation/check-live-doctor-2-1794692650335-1893955.log`: balance 42.779592 and daily limit 1000, with no raw user_data response or login printed.
- `check recheck-capture-audit-file: 0 implementation/check-recheck-capture-audit-file-1794692936611-1912732.log`: my offline audit verifies all six manifests' input tasks and endpoint fingerprints. It compares each original saved answer byte-for-byte with its committed fixture and verifies the original HTTP/task success and costs. The three fresh manifests each have one successful paid attempt. Their six known costs sum to $0.01510. This is offline file inspection, not another API call.
- `implementation/check-break-C4-reuse-1794692658958-1894308.log`: disabling reuse makes the case red on the exclusive-write failure. `check-break-C5-40501-1794692660844-1894431.log`: retrying 40501 makes calls=4 rather than 1. `check-break-C6-cap-1794692662829-1894544.log`: disabling the cap makes the expected typed failure disappear. `check-break-C9-scrub-1794692664686-1894670.log`: unscrubbed answer contains the sentinel login. These are valid deliberate breaks, with final clean-source green runs afterward. C3's log is accepted as a red assertion, but its external request and audit gap require the correction above.
- `implementation/check-checkfix-test-integrations-1794692672135-1894880.log`: **612 pass, 0 fail**, including all 50 current DataForSEO cases, after the latest test/helper change. It runs the configured isolated integration runner without skips or omitted cases. No additional suite rerun was needed in review.
- `implementation/check-cheap-1794692696251-1895146.log`: configured cheap completed green on reviewed head 604078027f, matching the fresh verify receipt reported by A. No known-red judgment or unrelated-failure retry is needed.

My first offline audit invocation, `check recheck-capture-audit: 0 implementation/check-recheck-capture-audit-1794692911611-1912094.log`, passed a Python script on stdin through run-check, which did not forward it. Its log is empty, so it proves nothing. I corrected the invocation to execute a temporary script file; only recheck-capture-audit-file above is evidence. That temporary file was deleted. Every review run completed with a check line.

### Repair Test-Change trailers and docs

The test-file path rule still matches integrations/tests/dataforseo.test.ts. All six added test commits carry its exact-path Test-Change trailer:

- `dc31e5b685` cites B-F1's caller email keyword/header tag source.
- `533efe6994` cites C5's network-loss-then-success attempt history.
- `b704f126a9` cites C5/C6 early-stop names and terminal states.
- `4b99428446` cites two resume invocations sharing one task/output directory.
- `d708da52b4` cites A-F1's misspelled-country error envelope/malformed response.
- `604078027f` cites the previously accepted already-aborted signal and B-F5. The changed existing case retains C7's outcome, now checks request wiring and has a demonstrated red break. Accepted.

Earlier base..a4084b932f trailers remain judged in the initial review. No old case was removed, no existing regression assertion was weakened, and no test/runner skip or disabled configuration was added. No proof is accepted from a run before its current test/helper/fixture edit. The new README was reopened, and the product repairs restore its documented promises. No further documented behavior changes, AREA.md edits or lesson removals occur in this repair.

No new reusable Nit is held. No operator-only action is open. Review B launched zero covered live/paid operations, changed no code/test/doc file and committed nothing. The requested next phase is **check.repair**, with B-F6's existing proof-case/report correction still belonging to A under the repair exception.

## check.repair follow-up, 2026-11-14

Starting and handed-off head: `604078027f460c6a346ef06cd7cde7af542b54bc`. Re-read the required skill/references, brief, design, plan, report and latest re-check. Only B-F6 is open. All product Fixes and B-F5 remain resolved. No code, test, input or fixture changed, so the existing 612-test green and configured cheap receipt remain current. No test/check rerun, live operation, paid launch or commit was necessary in this handoff-only pass. The worktree is clean.

### Handed to A

- **B-F6:** C2 still needs actual per-endpoint capture commands mapped to the existing dated recordings/manifests/receipts. The existing CLI, recovered inputs/manifests and original command history supply this capture provenance. C3 needs its existing refusal proof corrected to install the current test runtime before a deliberate guard break, a receipted red without live network access and a current green suite afterward. Reconcile the already-recorded synthetic-credential HTTP 401 attempt separately from the six successful account requests and their $0.0151 known cost. These are missing capture/proof content and an existing test-boundary correction, both assigned to A by the check.repair exception. No further live capture or replay of the accidental request is requested.

### Repeated-finding cause and related-path search

The first evidence repair recovered the real answer/manifests and added live receipts but omitted the actual capture invocations. Its C3 deliberate break exercised the refusal case without installing the external-fetch override, so the guard's removal reached the live host with synthetic credentials; that additional attempt was absent from the reconciliation. This explains why the original B-F6 remained open despite successful capture recovery.

I inspected the refusal cases and shared installRuntime/getDataforseoRuntime behavior at the handed-off head. All seven paid-refusal tests lack a fetch override at entry; the occupied-name case overrides only time/nonce. The doctor's missing-credential case and locations' missing-country case likewise rely on stopping before default fetch. Correct this shared negative-proof boundary with the already-existing runtime seam wherever such a guard break can reach it, rather than protecting only the previously exercised unknown-field case. Existing recording/error replay cases already install that seam. No new proof machinery is needed.

This pass hands the exception to A and does not make a product repair, so it adds no reproduction test of B's own. A's corrected C3 proof must show the deliberate break red locally and the current unchanged/corrected criterion suite green; the old external HTTP 401 run cannot stand in for that safe boundary proof. There is no operator-only action and no missing prerequisite machinery. Requested next phase: **check.fix**, slot A.

## Re-check round 2, 2026-11-14

Verdict: **ready**. **B-F6 resolved. All initial Fixes are resolved.**

Prior reviewed head: `604078027f460c6a346ef06cd7cde7af542b54bc`. Reviewed head: `41db52824ac07215c3cc8eaee97cb88af9bfc85f`. Prior and current base: `2c02bf12b59521c2181ff37446ea483545cf535a`.

The report records a clean branch refresh. I computed `git range-diff 2c02bf12b59521c2181ff37446ea483545cf535a..604078027f460c6a346ef06cd7cde7af542b54bc 2c02bf12b59521c2181ff37446ea483545cf535a..41db52824ac07215c3cc8eaee97cb88af9bfc85f` through run-check. `check recheck2-range-diff: 0 implementation/check-recheck2-range-diff-1794693285004-1933295.log`, read with akrogon log, shows all 17 previous commits unchanged and only `41db52824a` added. No main commit or conflict resolution entered this review. The only code diff is the existing test file's external-fetch setup.

### F6 closure

The report's round-2 capture table now records each command with its endpoint command name, credential-loading method, task input, out folder, max-cost flag where paid, date, recording and original/re-proof manifest/receipt mapping. The preserved input aliases identify the recovered verbatim tasks. This supplies the missing C2 capture provenance without another live call. The prior offline audit already proved the original answer files match the committed fixtures and all six successful paid manifests' input fingerprints and costs; that evidence remains current because no product input, recording or manifest changed.

The report separately records the accidental SERP POST with synthetic test credentials, HTTP 401 and absent response-cost evidence. It reserves the highest observed single cost, $0.0054, under the unanswered-attempt convention. Six successful account paid calls have known cost $0.0151; including that conservative reserve gives $0.0205, within the $0.25 grant. The new entry does not claim an observed extra charge to the operator account. Including both implementation and the first repair's free proofs, the leaf's known live history is six successful paid account calls, four free account calls, and that one rejected synthetic-identity attempt. This review added none.

`41db52824a` installs the current external-fetch seam in all seven paid refusal cases, the doctor credential-refusal case and the locations country-refusal case. The occupied-manifest case retains its deterministic clock/nonce through the same helper. The handler records attempted dispatches and fails locally, so the same guard break cannot reach default real fetch. Existing assertions still require the original refusal outcomes and no calls. This fixes the shared proof boundary rather than only the previously exercised field case.

`check break-C3-field-2: 1 implementation/check-break-C3-field-2-1794693193424-1917718.log`, read with akrogon log, shows the removed allowed-field guard reaching only the locally injected fetch and failing the original field-refusal case. The recorded reason is the local no-network refusal, not an HTTP response. The product edit was reverted before the complete green run. This is the required deliberate break for the existing C3 proof, with no new live request or paid count.

### Current verification

All cited logs were read back with akrogon log:

- `check checkfix2-test-integrations: 0 implementation/check-checkfix2-test-integrations-1794693200800-1918008.log`: **612 pass, 0 fail**, including all 50 DataForSEO cases and every prior bug reproduction, after the latest test/helper change. The configured isolated integration runner executes all planned cases without filtering, skipping or disabling them. Its results are current for this head.
- `implementation/check-cheap-1794693234158-1918351.log`: configured cheap completed successfully on `41db52824a`, matching the reported fresh verify receipt. No known-red agreement or retry is required. The latest check.fix timing rows match the local C3 break, integration suite, setup and cheap runs; no new live-capture run was launched in round 2.
- The prior C1/C2/C8 live receipts, fixture comparisons, C7 timeout break/green and repaired behavior proofs remain valid. No code change in this round affects their product inputs or recordings.

There is no missing current proof run, unhandled red configured check or unfinished run. No additional suite rerun was necessary during review. Worktree status is clean, and the repair diff passes git diff --check.

### Trailer and scope judgment

`41db52824a` ends with `Test-Change: integrations/tests/dataforseo.test.ts installs the test runtime at every refusal/no-network boundary per review finding B-F6 (guard break reached the live API; synthetic-credential POST observed at check-break-C3-field-1794692657150)`. The exact path matches src/test-files.ts. Its source is the previously observed live request, and the correction preserves every acceptance assertion while making dispatch observable and local. Accepted. Earlier base..HEAD trailers retain their prior recorded judgments.

The new README was reopened. No documented product behavior, command surface, dependency, provider request, AREA.md pointer or lesson line changed in this round. No new defect or reusable Nit is held. All B-F1 through B-F6 and A-F1 remain closed, and no operator action is open. Review B changed only this authoritative review artifact, committed nothing and launched no covered live operation. Requested destination: **merge**, verdict **ready**.

## Merge attempt 31f1e912-c4e9-4987-8938-a316e8ed288f, 2026-11-14

Applied top/tested head: `41db52824ac07215c3cc8eaee97cb88af9bfc85f`. Rebase target/built_on: `2c02bf12b59521c2181ff37446ea483545cf535a`. The holder's branch already sits at the command-applied top with a clean worktree; no fetch, rebase or commit was performed.

The land run handed over red merge verify `d4ff911b-f7de-4e9f-9527-61e87385e460`. I read its kept output through `akrogon log implementation/check-verify-1794694021506-1935057.log`. Receipt command, exactly as invoked: `bun run framework:verify` (merge check label verify), launched by `akrogon verify --attempt 31f1e912-c4e9-4987-8938-a316e8ed288f`. Its whole-framework runner completed by its own non-zero verdict, not a process kill. One test failed: `desktop nav measure on the frozen package render > links left of the nav container or viewport report overflow`, under test:render-satellite. Output: `CDP Emulation.setFocusEmulationEnabled timed out`, at `.claude/skills/_shared/libraries/page-measure.mjs:1189`; suite summary 331 pass, 1 fail. The test's internal CDP timeout occurred inside a run that finished with its own summary.

The leaf diff touches only the DataForSEO module/tests/recordings and its env-example block, with no change to page-measure, render-satellite, browser ownership, package scripts or browser/runtime configuration. There is no plausible causal change in this leaf for the CDP focus timeout. Under the merge retry rule, run `akrogon verify --attempt 31f1e912-c4e9-4987-8938-a316e8ed288f` once more on this unchanged head before any known-red judgment or repair.

### Merge retry result

Same-head retry `e9cdf587-e471-431e-8238-63a2c74a16a7` is **green** at `41db52824ac07215c3cc8eaee97cb88af9bfc85f`, unchanged tree `44621983bad8d61b9f107175af1836e4f18aa8c0`. Receipt command `bun run framework:verify` exited 0; `verify verify: 0 implementation/check-verify-1794694790047-2245087.log`. I read the receipt and kept log with akrogon log: no failing test title, render-satellite 332 pass/0 fail, integrations 612 pass/0 fail, and every framework group completed. The first red's internal CDP timeout is recorded **inconsistent**, with the original red log `implementation/check-verify-1794694021506-1935057.log` and this green retry log. No known-red comparison or base-red filing is appropriate for a green retry.

Completion owner is the grouped issue dataforseo-integration. Its ISSUE.md and both leaf briefs (dataforseo-commands and env-example-tidy) were read for the completion context. Only this holder is being merged. No source repair, commit, fetch, rebase or covered live operation was made during this merge pass.

`akrogon phase dataforseo-commands merged --slot B --check --attempt 31f1e912-c4e9-4987-8938-a316e8ed288f` returned `ok` for the green tested top. Proceeding to the command-owned fast-forward push under the same attempt.
