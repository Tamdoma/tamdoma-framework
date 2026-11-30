# Slot B review

2026-11-29 · `check.review` · Verdict `fix`.

- Base `eb70443fa4d4d34505a06b0abb758e7039902a8a`
- Reviewed head `37f97fc1a2848685d31d94fa67160c945cab5d37`

## Fixes

- **F1. The join-prep gate still accepts a build that registers a service worker.** Join prep builds the live and candidate commits and passes both to `captureSite({ distDir })` at `deploy-core.ts:2168`. That mode uses the insecure `http://192.0.2.1` origin at `unchanged-output.ts:564,1164`. A generated PWA registration guarded by `'serviceWorker' in navigator` therefore never runs in the gate. The same classic worker on a secure-context origin is refused by this head. I replayed the gate's two dist captures and its comparison with a protected live route and a declared new offer. The gate returned `pass: true` and never requested the worker script. The brief explicitly requires the actual gate to refuse a site that registers a worker, and its criterion 4 also requires the insecure-origin load-handler capture to keep working. The current suite proves those modes separately and does not exercise worker refusal through the join-prep path. [Chromium trace](implementation/check-review-b-classic-and-module-1795976415233-4157034.log) · [Vite PWA generated registration](https://github.com/vite-pwa/vite-plugin-pwa/blob/main/src/html.ts).
- **F2. The wrapper drops `register()` options and changes the browser's decision.** At `unchanged-output.ts:919–922` the wrapper forwards only `scriptURL`. Vite PWA generates calls with `scope` and `type`, and Chromium defaults an omitted type to classic. For a module worker with an import, native Chromium registered the worker, while the same page in `captureSite({ baseUrl })` ran its rejection handler and the capture passed. This violates criterion 1 and the registration-signal decision that page code gets the native resolve or reject behavior. Keep the native registration call's options and cover a worker that succeeds only with them. [Chromium trace](implementation/check-review-b-classic-and-module-1795976415233-4157034.log) · [Vite PWA generated registration](https://github.com/vite-pwa/vite-plugin-pwa/blob/main/src/html.ts) · [Service Worker registration algorithm](https://www.w3.org/TR/service-workers/#dom-serviceworkercontainer-register).
- **F3. A rejected call can hide a different pending call for the same URL.** At `unchanged-output.ts:741–752,967–993`, the main frame's entries are merged before subframe entries. A later rejected entry replaces a pending entry by URL even when the two entries came from different frames. In Chromium, I held `/sw.js` for the top-level page and served a same-origin iframe whose `worker-src 'none'` policy rejects its registration of the same URL. The top-level-only control reached the bound and named `/sw.js`. With the iframe, the capture resolved while the same worker response was held and only the iframe's rejection was observed. The report describes this as transient, but it can end the capture before the pending call gets its own outcome. This misses criterion 2 and the binding decision that pending work keeps the page unsettled. Track outcomes per call until the URL-level decision, and cover a pending call alongside a rejected sibling. [Chromium trace](implementation/check-review-b-pending-sibling-1795976356233-4155118.log).
- **F4. A route failure can still start a page poll after close begins.** At `unchanged-output.ts:1073–1075`, the navigation task moves from `await nav.text()` into `settle()` without rechecking the abort flag. At line 949, settle resets cancellation and issues its first page evaluate. I used a real HTML response and a real reset of a held `/app.js` request, with the completed Playwright document-text result released when `context.close()` started to control the order. The trace shows the route failure, close start, a new `page.evaluate`, and rejection naming the reset asset. This violates criterion 5 and the failed-exit contract. The current proof holds only an already-entered evaluate, so it misses the failure before polling starts. Abort must survive the document-read boundary. [Chromium trace](implementation/check-review-b-after-close-1795976381572-4156045.log).

## Verification

- Read back the retained `bun run test:cf-workers-deploy` proof on the reviewed head. It ran the planned lane with 646 passing tests and zero failures. The focused capture proof passed all eight cases. The branch leaves the planned runner and its configuration intact. [Suite log](implementation/check-cf-workers-deploy-suite-1795976089308-4114676.log) · [Capture log](implementation/check-capture-cluster-head2-1795976029889-4110309.log).
- Read back the planning evidence. T1, T2, T3 and T5 reproduced their base failures, T4 passed on base and failed with the injected init-script break, and both T6 cases timed out with the deliberate break. The late assertion error in the deliberate-break log follows the first test's timeout and runner teardown. Both tests ran and reached their own timeout. The configured `cheap` check has a green `akrogon verify` receipt on the reviewed head. [Deliberate-break log](implementation/check-t6-deliberate-break-1795975173033-4047477.log) · [Cheap check log](implementation/check-cheap-1795976117110-4123611.log).
- The three local Chromium diagnostics used the real capture boundary. No live deploy or paid operation was needed. The diagnostics show the reported mechanisms. The link to the original field flakes remains unproven.
- Reviewed the deployment skill's join-prep gate description, its subroutines, the reference index and the capture module header. No documented behavior changed. No `AREA.md` or lesson entry changed. `git diff --check origin/main...HEAD` passed.

## Test-Change trailer

Commit `960a087878` contains the only trailer in `origin/main..HEAD`.

> Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts adds the six capture-sw-settle criterion proofs and rewrites the two settle-bound tests per brief done-criteria 1-6 and clock-proofs 1a (drop the busy loop and the 1800 ms line, drive the bound through a sentinel settleTimeout); the existing service worker test gains the /hold-in-flight ordering per registration-signal 2a; no other existing expectation changed.

Accepted. The two settle tests keep the message and unhandled-rejection checks while replacing the clock assertions as required by criterion 6 and clock-proofs 1a. The registration test now proves the hold ordering required by registration-signal 2a. The other test cases are additions.

## 2026-11-29 check.repair

Both initial reviews cover `37f97fc1a2848685d31d94fa67160c945cab5d37`. Slot A recorded no additional Fixes or operator actions. All four Fixes need a product change and a red-first proof. The current tests pass with each defect present, so none can accept the corresponding repair on its own.

### Handed to A

- **F1.** Repair the join-prep gate together with a proof that exercises its built-artifact capture path and catches the false pass. Preserve criterion 4's insecure-origin dist capture. The plan currently lists the gate caller as read-only, so carry that scope constraint into the repair decision. [Gate trace](implementation/check-review-b-classic-and-module-1795976415233-4157034.log).
- **F2.** Preserve the native registration arguments and prove refusal of a real module worker that needs its registration options. The existing eventless proof uses a classic worker and passes with the options dropped. [Module trace](implementation/check-review-b-classic-and-module-1795976415233-4157034.log).
- **F3.** Preserve separate call outcomes for registrations of the same URL and prove that a rejected frame registration cannot release a capture while another call is pending. The current bound proof exercises one registration. [Concurrent registration trace](implementation/check-review-b-pending-sibling-1795976356233-4155118.log).
- **F4.** Preserve abort across the document-text await and prove that the route failure can close the context without starting a new poll. The existing proof injects the failure after the poll has entered. [Close-order trace](implementation/check-review-b-after-close-1795976381572-4156045.log).

Slot B made no repair commits. The handoff moves the work to `check.fix` for the product and test changes together.

## 2026-11-29 check.review after check.fix

Verdict `fix`. Reviewed `37f97fc1a2848685d31d94fa67160c945cab5d37..4513291bac2cbf6d8bc59649367b96e1b502827d`. The tracked base is still `eb70443fa4d4d34505a06b0abb758e7039902a8a`.

- **F1.** The join-prep built-artifact capture now refuses the classic worker. I also ran the same dist capture with classic and module workers that load a second script. Both registered in native Chromium on loopback and both were refused by the repaired dist capture with the absolute worker URL. [Composition trace](implementation/check-review-b-dist-worker-deps-1795979627914-189515.log).
- **F2.** The wrapper forwards `options`. The module worker that passed capture on the prior head is now refused.
- **F3.** The same-poll fold keeps the top-level call pending when the iframe's call rejects. The repaired proof reaches the driven bound and names the held worker script.
- **F4.** The abort check after `nav.text()` stops the first poll when the failure already started teardown. The proof observes zero post-close evaluate calls and the original reset-asset failure.

### Fix

- **F5. The repair removed the real insecure dist capture required by criterion 4.** [Brief criterion 4](brief.md#done-criteria) names a dist folder at `LOCAL_ORIGIN` where the browser lacks `navigator.serviceWorker`. [Binding design](design.md#registration-signal-forksregistration-signalmd-as-pick-1a-with-correction) explicitly identifies that dist context as insecure. The repair changes the origin used by every `captureSite({ distDir })` caller to HTTPS at `unchanged-output.ts:566,1183`. My unmodified Chromium run recorded `true-object.txt` at both widths, showing a secure context with the native API. The test at `deploy-core.test.ts:10893` now deletes the API in a separate init script and only checks the fetch. It can also pass if the product init script already ran with the API present, since Playwright leaves the order of multiple init scripts undefined. The earlier result on the prior reviewed head could not prove the rewritten test on the original base or the real insecure path on the repaired head. Keep real built-artifact refusal for F1 and restore a real insecure `distDir` capture that verifies the API is absent and the load fetch is recorded. [Native dist trace](implementation/check-review-b-dist-native-api-1795979665706-193758.log) · [Original base T4 log](implementation/check-t4-dist-no-sw-1795975019297-4027366.log) · [Playwright init script contract](https://playwright.dev/docs/api/class-browsercontext#browser-context-add-init-script).

### Evidence and trailers

- Read the four red-first failures on the prior reviewed code and the repaired deploy suite on the committed head. The suite ran the original lane and all four new cases with 650 passes and zero failures. The configured `cheap` check has a green leaf receipt on `4513291bac`. The injected T4 violation still turns the rewritten test red, but that run tests the injected absence described in F5. [Prior-head reproduction log](implementation/check-fix-repros-red-1795978593181-127832.log) · [Repaired suite](implementation/check-cf-workers-deploy-suite-fixed-1795979497897-163777.log) · [Configured check](implementation/check-cheap-1795979524174-172286.log) · [T4 injection](implementation/check-t4-violation-fixed-1795979454510-162404.log).
- Read the deployment skill's join-prep gate description and followed its index references. No documented behavior changed there. No `AREA.md` was touched. The repair diff passed `git diff --check`.

- `5d2f0401f4` Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts moves the DIST_ORIGIN mirror to https://capture.invalid ahead of the F1 product repair so the drift-guard comparison keeps comparing like with like, citing review-B F1's Chromium trace (implementation/check-review-b-classic-and-module-1795976415233-4157034.log) and the plan correction dated 2026-11-29; red until the product repair lands, as the reproduction state already is; no expectation content changed.
- `b4e87a1154` Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts rewrites the criterion-4 dist test's API absence from the insecure LOCAL_ORIGIN premise to a first-init-script deletion of Navigator.prototype.serviceWorker (probed 2026-11-29: deletion sticks, init scripts run in registration order), citing brief done-criterion 4 whose proof obligations — distDir capture, absent API, load-handler fetch recorded — are unchanged, and review-B F1 whose Chromium trace (implementation/check-review-b-classic-and-module-1795976415233-4157034.log) proved the insecure origin makes registration impossible in dist mode; adds reproduction tests for review-B F1 (same trace), F2 (same trace plus the 2026-11-29 probe: a static import rejects as classic and resolves with type module), F3 (implementation/check-review-b-pending-sibling-1795976356233-4155118.log) and F4 (implementation/check-review-b-after-close-1795976381572-4156045.log); no other existing expectation changed.

The four reproduction additions in `b4e87a1154` cite the matching browser traces. The T4 replacement in the same trailer claims equivalence, which F5 disproves. The `5d2f0401f4` mirror update keeps the existing drift guard aligned with the repaired origin and will need to track the final F1/F5 choice. No other test files or runner configuration changed.

## 2026-11-29 check.repair after the first re-check

F5 is the only open Fix on `4513291bac2cbf6d8bc59649367b96e1b502827d`. Read back both Chromium traces. One confirms the normal dist capture now exposes the native API at both widths. The other confirms that built classic and module workers are refused with the absolute script URL.

### Handed to A

- **F5.** The origin selection and its proof need to change together. Every dist caller currently reaches the same HTTPS assignment, and the rewritten T4 can pass through a shim regardless of whether the browser naturally lacks the API. Restore a real insecure `distDir` capture that proves the API is naturally absent and the load fetch is recorded. Keep the join-prep built-artifact path able to refuse a registering worker, and verify both outcomes on the same repaired head. The original base T4 evidence and the current traces are linked above.

Slot B made no repair commits. F5 needs a product-and-test repair under `check.fix`.

## 2026-11-29 check.review after the second check.fix

Verdict `ready`. Reviewed `4513291bac2cbf6d8bc59649367b96e1b502827d..be77b7cccd3d75b026e95a98a2ab3fb621bc286f`. The tracked base remains `eb70443fa4d4d34505a06b0abb758e7039902a8a`.

- **F5 resolved.** The opt-in dist capture uses `http://192.0.2.1`. The page's real load handler reports that the browser lacks the service worker API at both widths, and the capture records both load fetch digests. The earlier head fails on the missing absence beacon, and the deliberate break times out when the init script touches the missing API. I also ran the final test file, blob `8c7f6351f768aae4658268b33228967147d34a37`, against the original base product in an isolated worktree. The test passed and the temporary worktree was removed. [Earlier-head failure](implementation/check-t4-f5-red-1795979968995-203713.log) · [Deliberate break](implementation/check-t4-violation-insecure-1795980210066-209445.log) · [Original-base run of the final test](implementation/check-review-b-t4-base-current-1795980341601-235180.log).
- **F1–F4 still pass.** Both join-prep captures use the secure dist default and the gate proof still refuses a registered worker by URL. Disk fulfillment uses the origin selected for the capture, so it serves the same artifacts in both modes. The planned deploy suite passed all 650 tests on the reviewed head. The configured `cheap` check has a green leaf receipt on that head. [Deploy suite](implementation/check-cf-workers-deploy-suite-f5-1795980241414-210335.log) · [Configured check](implementation/check-cheap-1795980272609-218892.log).
- Opened the join-prep gate documentation and checked the reference index. No documented behavior changed. No `AREA.md` or runner configuration changed. The repair diff passed `git diff --check`.

Commit `a6066892fc` carries the only new trailer.

> Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts replaces the deletion-shim criterion-4 test with a real insecure distDir capture that proves natural API absence behaviorally (the load handler fetches /sw-absent.txt or /sw-present.txt by the real 'serviceWorker' in navigator check), citing review-B F5: the shim tested a synthetic environment rather than the real protected scenario and leaned on init-script ordering the Playwright documentation does not guarantee; red on head 4513291bac because no insecure dist capture exists there — check t4-f5-red: 1 implementation/check-t4-f5-red-1795979968995-203713.log; the /late.txt digest assertions from the criterion are unchanged.

Accepted. The rewrite restores the real browser condition required by criterion 4 and preserves the load-fetch digest assertions. No remaining Fixes, Nits, or operator actions.
