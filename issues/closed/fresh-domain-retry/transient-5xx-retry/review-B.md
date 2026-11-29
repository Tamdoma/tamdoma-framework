# Slot B review

Initial review on 2026-11-29. Base `864f7b3b9ee92d3fa584c1c2d24c4c25509c1607`. Head `890f8ed02d843b12013ca7692be7b804c1570f21`.

Verdict `fix`.

## Fixes

### F1. A 500 with an interrupted body aborts the smoke

`subroutines/validation/url-smoke/index.ts:184` reads the body before classifying the HTTP status. The production path passes a timeout signal into pinned fetch, which returns after the response headers. If the server closes the connection during a 500 body, `response.text()` rejects outside the request catch, and the round exits before recording the 500 or checking whether to retry. A local HTTP server using the real pinned transport sent 500 headers, a partial body, and closed the socket. It was ready to send a self-canonical 200 on request 2. The smoke raised raw `ECONNRESET` from line 184 after one request and zero waits. Both the single-site failure writer and the network loop handle `DeployHalt`, so this can also abort the remaining network sweep and skip the per-site failure evidence. This violates the brief's status-based retry rule and C3's recovery outcome. Preserve classification of the received status when the body cannot be read and prove recovery through the smoke boundary.

`check review-b-smoke-body-read: 1 implementation/check-review-b-smoke-body-read-1795909416045-1527679.log`. The probe used a loopback listener, the existing pinned transport and an injected wait. The listener and temporary dist were removed in its cleanup.

### F2. Stop rules in the smoke docs

`subroutines/validation/url-smoke.md:92–96` and the comment above `checkUrlSmoke` say a permanent failure stops the run “at once.” A deploy with a 404 and a 500 in the same round still finishes that round and reports both URLs. The docs also omit the successful stop when the retry set is empty. The Markdown's unconditional “Exhausted or stopped rounds halt” also reads as a failure when the last allowed round succeeds. Criterion 5 requires both texts to state that the first round requests every URL, each round completes before the stop decision, and the halt lists the remaining failures once per URL. Keep the existing early-stop example for unretried 5xx replies.

### F3. The retry tests count backoffs without proving when they happen

The C1 test at `test/subroutines/validation/liveness.test.ts:281` and the C3 test at `test/url-smoke.test.ts:368` assert the final wait arrays and the final request counts independently. A regression that defers the same waits until after the recovery requests can still pass both tests. The production probes need the delay before retrying so the freshly attached domain has time to recover, the behavior C1 and C3 explicitly require. The existing injected request and sleep callbacks can record a shared sequence or the wait count at request time. The C3 proof should also check that every first-round request completed before the wait.

## Verification

- Read the red-first log `implementation/check-criteria-red-1795905421009-2744720.log` through `akrogon log`. The four retry and exhaustion cases failed on pre-implementation code. The six permanent-failure guards passed.
- Read the two planned checks on the reviewed head. `liveness-criteria` ran the planned isolated liveness test file with 16 passes. `smoke-criteria` ran the planned isolated smoke test file with 14 passes after the fixture correction. Logs are `implementation/check-liveness-criteria-1795908269699-334382.log` and `implementation/check-smoke-criteria-1795908269909-761406.log`. Both commands ran their full test files with the planned runner inputs.
- The planned `bun run test:cf-pages-deploy` passed 248 tests across 12 files, including the reconciliation and invariant tests. Log `implementation/check-cf-pages-suite-1795908739996-771637.log`. The verify receipt `9ddef292-985a-4c66-93e6-7f81fb705dab` records setup and the configured `cheap` check at exit 0 for the reviewed head and base. `git diff --check` passed.
- Read the four C5 texts, then traced `priorState`, `recordDeployFailure` and the pending holder in the deploy caller. The liveness rule and rollback invariant match the code and retain the required literals. The smoke texts need F2. The quickref and index pointers still match the terminal contract. Verification used local fixtures.

## Test-Change trailers

- `746300062a` — `Test-Change: .claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts new retry cases for brief criteria 1-2 (transient 5xx backoff, exactly-N exhaustion, permanent-failure guards)`. The new cases match the brief and #913.
- `746300062a` — `Test-Change: .claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts new retry-round cases for brief criteria 3-4 plus per-call serveDist overrides (transient retry pass, exactly-N rounds, early-stop composition)`. Added cases match the brief and #920. The helper preserves behavior for the existing literal overrides.
- `f8bf8b2113` — `Test-Change: .claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts corrected one wrong expectation in the criterion-3 retry test (round-2 answers now serve real self-canonical dist bytes via undefined fallback); no existing expectation changed`. Accepted against brief criterion 3. The U2 log `implementation/check-u2-smoke-1795906585068-3533857.log` shows the old override reached round 2 with an empty body and failed on a missing canonical. The correction serves the real fixture body in round 2, keeps the round-1 failures and all assertions, and passes the planned command on the reviewed head. The pre-retry implementation still halts before the changed second-round response can be reached. The corrected case ran through the original proof command.

## 2026-11-29 check.repair

Read both initial reviews at `890f8ed02d843b12013ca7692be7b804c1570f21`. Slot A recorded a ready verdict. Slot B owns the C5 documentation correction (F2) and C1/C3 test correction (F3).

### Repaired by B

- **F2** `81d4b2bab7` corrects C5 in the smoke Markdown and function comment. Before, both said a permanent failure “stops the run at once.” Both now say round 1 requests every URL, the smoke decides after the round completes, a successful final round passes, and the failure list has one entry per failed URL. The Markdown names unretried 5xx replies when a permanent failure stops the smoke. Read the four C5 texts against the brief and checked the stop, wait, and halt conditions in the function.
- **F3** `8b351206ae` corrects the C1 and C3 proofs through their existing injected `pinned`, `fetch` and `sleep` callbacks. The old tests counted calls and configured waits at the end. C1 now also checks that one, then two pinned calls have started at the end of each wait. C3 checks that all first-round requests complete before the wait and that the requests started through the end of the wait are exactly the first-round URLs.
- Replaced `await sleep` with `void sleep` at the two transient retry points for one controlled comparison. The old tests passed all 30 cases (`check repair-b-old-unawaited-backoff: 0 implementation/check-repair-b-old-unawaited-backoff-1795909540462-1824854.log`). The same break and commands after the correction ran all 30 cases and failed exactly C1 and C3 (`check repair-b-new-unawaited-backoff: 1 implementation/check-repair-b-new-unawaited-backoff-1795909629384-1853485.log`). C1 saw attempts 2 and 3 at wait completion. C3 saw both retry URLs start before the wait completed. Restored both waits before committing.
- On `8b351206ae6b630bf66900dfc1d2bcbf5aaf9364`, the original isolated proof commands passed C1–C4: `check liveness-criteria: 0 implementation/check-liveness-criteria-1795909657429-1864955.log` (16 passed) and `check smoke-criteria: 0 implementation/check-smoke-criteria-1795909654489-1864957.log` (14 passed). `check repair-b-lint: 0 implementation/check-repair-b-lint-1795909640261-1857129.log` recorded the pre-existing unused-parameter warning and import notes. `git diff --check` passed.

### Handed to A

- F1 needs both a smoke code change and a regression test. The existing cases give 5xx responses readable bodies, so they cannot accept this repair. Reproduce the interrupted 500 body and recovery from the kept loopback probe through the existing `checkUrlSmoke` boundary and preserve the received 500 as a status-based retry.

## 2026-11-29 check.review after check.fix

Verdict `fix`. Reviewed base `70c01326cbb16d13cc188727123c3522e10bd737` and head `a1257b1f5d7067ef66dd610ff2b8f15038169e08`.

Computed `git range-diff 864f7b3b9e..890f8ed02d 70c01326cb..a1257b1f5d` from the original review and the verified repair head. The original five commits match. The additions are B's F2/F3 repairs and A's F1 reproduction and fix. A second range comparison from B's handoff `8b351206ae` shows that only `66712b2965` and `a1257b1f5d` were added after B's repairs. The review used the repair changes, excluding main's changes.

### Earlier fixes

- **F1** The smoke now classifies a received 500 before reading its body. The new test uses a 500 response whose body stream errors and a valid 200 on retry. The pre-fix run failed on the body error (14 passed, 1 failed). The fixed run passed all 15 cases. The new defect below concerns cleanup of the discarded response.
- **F2** The rebased smoke docs and comment still state when the round completes, when the smoke stops, and how it lists failures.
- **F3** The rebase preserved both ordering assertions. The repaired head passed 16 liveness cases and 15 smoke cases, including the assertions that the waits finish before the retry requests begin.

### F4. Skipping non-200 bodies bypasses the smoke concurrency limit

The new early `continue` in `subroutines/validation/url-smoke/index.ts:186–189` releases the worker slot while the body transfer is still open. In the fresh-domain network deploy path from #920, `finishActivatedDeploy` passes the emitted URLs and settled addresses to `checkUrlSmoke`. The real pinned fetch resolves on headers even if the response body stalls. As the worker takes on more URLs, live transfers can exceed the configured limit and outlast the smoke run. Plan D3 requires the existing sweep concurrency.

A local HTTP probe used the real pinned transport, nine emitted URLs, one round, and the default concurrency of eight. Each URL returned 503 headers and a partial body. The smoke reported `URL_SMOKE_FAILED` with nine transfers still open. In a one-URL recovery probe, the first 503 transfer remained open when the retry returned 200 and after the smoke passed. The probes closed all local connections and removed their temp dists in cleanup.

- `check review-b-smoke-concurrency: 1 implementation/check-review-b-smoke-concurrency-1795910729161-2497608.log`. Peak open and open at the halt were both 9.
- `check review-b-unread-smoke-body: 1 implementation/check-review-b-unread-smoke-body-1795910698021-2481434.log`. Two requests, smoke passed, first connection still open after completion.

Finish or cancel an unused response body before releasing the worker slot. Preserve the status classification if cleanup fails so an interrupted 500 still retries and a permanent HTTP status still stops after the round.

### Verification

A recorded the repair in `repair.md`. Read `implementation/check-f1-repro-red-1795910328003-2332705.log`, `implementation/check-f1-smoke-criteria-1795910428786-2382841.log`, `implementation/check-f1-liveness-criteria-1795910546654-2405499.log`, and `implementation/check-f1-cf-pages-suite2-1795910529938-2391136.log`. The planned deploy suite passed 249 cases. The earlier `f1-cf-pages-suite` log contains a wrong-script diagnostic. The full successful run used the planned command and includes the new F1 case. Verify receipt `d197f71e-af70-4526-a3d4-7f4fbbc3d145` shows setup and `cheap` at exit 0 for the reviewed head and base. `git diff --check` passed.

The rebased B trailers in `14c931fcb1` match the previously accepted C1/C3 citations. A's `66712b2965` trailer, `Test-Change: .claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts added the F1 reproduction case for review finding F1 (interrupted 500 body retries as its received status and recovers); no existing expectation changed`, cites the kept F1 pinned-HTTP reproduction and adds the corresponding red-first test.

## 2026-11-29 check.repair round 2

Reviewed head `a1257b1f5d7067ef66dd610ff2b8f15038169e08`. F4 is the open Fix from the latest review. The F1 test checks recovery after a failed body read. The other smoke and pinned transport tests check request counts, status, and serving behavior. The existing suite has no check for releasing an open error response before reusing a smoke worker slot.

Read back both F4 red logs on this head. A transport-only diagnostic then confirmed that awaiting `response.body.cancel()` closed an outstanding 503 body on the real Bun pinned path. `check repair-b-pinned-body-cancel: 0 implementation/check-repair-b-pinned-body-cancel-1795910832543-2536550.log`. The diagnostic tests the cancellation mechanism. A smoke-boundary regression should exercise the worker and prove cleanup happens before it takes another URL.

### Handed to A

- **F4** needs the product cleanup and a new red-first test at the `checkUrlSmoke` boundary. The current test suite misses the open-body concurrency regression shown in `check-review-b-smoke-concurrency-1795910729161-2497608.log`. Use an existing test seam to prove release of an unused non-200 body before the worker proceeds. Keep the received status when cleanup rejects so F1 and the permanent-status behavior still hold.

## 2026-11-29 check.review after check.fix round 2

Verdict `ready`. Reviewed base `3674ca9aca8abbfb7e13020839a0675c1b05f3a3` and head `2c19c96a181f881c11eb463421c2b93e964a2edc`. The range comparison `70c01326cb..a1257b1f5d` against `3674ca9aca..2c19c96a18` matched all nine prior commits and added only `8a5689ee39` and `2c19c96a18`. This review covered those two commits.

- **F4 verified.** The non-200 branch records the received status and awaits body cancellation before the worker proceeds. The new smoke-boundary test failed before the fix when the 503 retry started without a cancellation (15 passed, 1 failed), then passed with the fix (16 passed). `implementation/check-f4-repro-red-1795911530795-2602089.log`, `implementation/check-f4-smoke-criteria-1795911575739-3056307.log`.
- The real pinned HTTP follow-up served nine stalled 503 responses. Peak open connections fell from nine to eight, and all nine closed within the probe's 150 ms observation window. An immediate server-side snapshot at halt still showed pending TCP close notifications. The follow-up waited for those events and observed zero open connections before the request timeout. `check review-b-smoke-concurrency: 1 implementation/check-review-b-smoke-concurrency-1795911736253-3114324.log`, `check review-b-smoke-concurrency-drained: 0 implementation/check-review-b-smoke-concurrency-drained-1795911756452-3117200.log`.
- **F1 verified.** The real pinned path recovered after a partial 500 body and one 7000 ms backoff. A separate stalled 503 probe confirmed that its first connection had closed by the recovery request. `check review-b-interrupted-smoke-body: 0 implementation/check-review-b-interrupted-smoke-body-1795911756289-3117199.log`, `check review-b-unread-smoke-body: 0 implementation/check-review-b-unread-smoke-body-1795911736371-3114325.log`. The loopback probes closed their listeners and removed their temporary dists.
- **F2/F3 verified.** The round boundary docs and wait-order assertions matched across the rebase. The planned deploy suite passed all 250 tests, including liveness, the smoke ordering case, and both response body regressions. `implementation/check-f4-cf-pages-suite-1795911622116-3065814.log`. Verify receipt `e8a2e28d-09d6-469a-88ef-129516ec3cbf` records setup and `cheap` at exit 0 for this head and base. `git diff --check` passed.

The `8a5689ee39` trailer, `Test-Change: .claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts added the F4 reproduction case for review finding F4 (unused non-200 body cancelled before the retry round proceeds); no existing expectation changed`, cites the F4 pinned HTTP finding and adds its red-first test.
