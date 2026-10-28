# Territory map, slot C: capture-load-wait (framework #470)

Date: 2026-10-28. Evidence tiers: T1 = recorded log or review, T2 = code, fixture or installed-type inspection on 2026-10-28, T3 = inference from T1 and T2.

## 1. Mechanism

What the wait protects: `captureRoute` records a response only when `requestfinished` fires. HTML is raw document text, so the wait exists to collect subresources and script fetches (srcset picks per width, fonts, `fetch()` targets) before digests are compared. A missed asset is a silent gate blind spot, and an asset missed on one side only is a false diff. (T2, unchanged-output.ts `captureRoute`, `onFinished`, header comment.)

M1 (most likely): no real request is pending at the timeout. Playwright's Chromium-side "no network connections for 500 ms" accounting never reports idle under parallel-verify load, even though `load` fired and, in dist mode, every request is fulfilled in-process from disk.

1. Both recorded failures show `domcontentloaded` and `load` fired, then 30 s with no networkidle. (T1, check-verify-1793184788378-3867299.log; T1, closed home-display-copy review-B.md, retry run 8de55f10.)
2. Both failures are join prep tests, which capture in dist mode only: origin is unroutable 192.0.2.1, every local request is disk-fulfilled by the route handler, no fixture server or TCP socket exists to hold a request open. (T2, deploy-core.ts `captureSite({ distDir })` live and candidate calls; T2, unchanged-output.ts `LOCAL_ORIGIN`, `handle`.)
3. The fixture page starts a fixed small set of loads: site.css, hero images, main.js, and main.js fetches `/assets/shared.json` once. No polling, WebSocket, EventSource or repeating request exists to keep the network busy for 30 s. (T2, fixtures/unchanged-output/01-clean-added-offer/live/dist/index.html, assets/main.js.)
4. Playwright itself marks `networkidle` DISCOURAGED for testing: "no network connections for at least 500 ms". Connection accounting is Chromium and driver state, not the page's request list. (T2, node_modules/playwright-core/types/types.d.ts `waitUntil`.)
5. Unchanged-head retries pass, and `akrogon flaky` (2026-10-28) shows this test family failing once per test name on 2026-10-28, which fits a load-window race rather than a fixture defect. (T1, INTAKE reproduction; T2, flaky output.)

M2 (possible, less likely): one route-handler `fulfill` or one request genuinely stalls under load, so a request stays open the full 30 s. Nothing in the handler waits on network in dist mode, so this needs a Chromium or driver stall on a single fulfill. (T3.)

M3 (rejected): the fixture server holds a long-lived request. In the failing path there is no fixture server; `serveDistDir` is not used by dist capture. (T2, `captureSite`.)

Confirm or disprove, in a scratch copy only: instrument `captureRoute` to track pending request URLs (handler entry minus exit) and, on the wait timing out, throw with that list and `interception.handlers.size`. Loop `captureSite` over the 01 fixture dist while the host carries verify-like parallel load.

1. Timeout with pending empty and handlers 0 confirms M1. The fix in section 3 removes the failing sensor.
2. Timeout with one URL repeatedly pending confirms M2. The drain fix alone is not sufficient, and the leaf must stop and return with that URL rather than ship the wait swap.
3. No timeout in the loop proves little on its own, since frequency is low (2 recorded hits, denominator unknown). The deterministic proof in section 5 carries the leaf.

## 2. System view: why this flake persists

1. Target mismatch: the gate's target is "every started response recorded". The sensor is wall-clock network quiet. The sensor fails under exactly the condition merge verify creates, heavy parallel host load, while the target was already met (`load` fired, requests disk-fulfilled).
2. Retry loop hides the signal: the merge seat's unchanged-head retry usually passes, so each occurrence costs about 21 min of serial lane time but produces no owner. The leaf that hits it has no deploy changes and is not authorized to change the capture, so the defect outlives every leaf that trips on it.
3. Sensor split: `akrogon flaky` counts by test name. This one line fails whichever join prep or capture test is running (two different names recorded), so no single count grows. The timeout error also carries no pending-request list, so each occurrence adds cost and no diagnostic input.
4. Pressure loop: slow verify (chart merge-verify-time, not re-charted here) pushes toward more parallelism, which raises host load, which raises this flake's rate, which adds full retries to the serial merge lane.

Removing the load-dependent sensor breaks loops 1 and 4 for this line. Naming pending URLs on any future timeout fixes the diagnostic half of loop 3 without new tooling.

## 3. Forks

### D1: completion signal for a page visit

1. O1, `load` only. One-word change, and `load` fired in both failures. Breaks the gate's purpose: `load` does not wait for `fetch()`. The fixture's own `/assets/shared.json` fetch would be captured only if it happens to finish first, which trades one load-dependent race for another and can pass changed bytes unseen. Invites flaky false diffs when one side captures the fetch and the other does not.
2. O2, `load` plus drain of our own in-flight work (pick). After `load`, wait until the route-handler set is empty, flush one page macrotask tick so chained fetches (a fetch started in a `.then` or a load handler) can start, and repeat if new work appeared. Ground truth is the handler set the code already tracks in `createRouteInterception`, in-process, not Chromium connection accounting. Removes the 500 ms quiet requirement and the networkidle call entirely. Cost: requests first started by a timer well after load (delayed analytics style) are no longer waited for. That loss is symmetric across live and candidate captures, and section 4 names it.
3. O3, `load` plus a fixed sleep. Still wall-clock, still a race under load, and adds the sleep to every route, width and capture in production deploys. Reject.
4. O4, keep networkidle, raise the timeout or retry the navigation. If M1 is driver accounting stuck not-idle, more time does not help. Raises worst-case merge cost. Reject.
5. O5, keep networkidle, proceed with partial capture on timeout. Silent false pass in a gate whose only job is proving output unchanged. Reject.

Pick: O2. It is the only option that removes the failing signal class while still waiting for the work the gate exists to record.

### D2: behavior when the drain does not finish

1. O1, throw within the existing 30 s per-width bound, naming the pending request URLs (pick). Fail-closed, same as today, but the next occurrence is diagnosable from the log alone. This is also the instrumentation that confirms or disproves M2 in production, for free.
2. O2, proceed with what was captured. Reject, same reason as D1 O5.

### D3: fix layer

1. O1, capture code in unchanged-output.ts (pick). Production join prep runs this same `captureSite`, so a test-only fix leaves the real deploy gate flaky. There is exactly one `networkidle` call in the deploy skill (T2, grep, 2026-10-28).
2. O2, test layer: retry the test, raise the bun test timeout, or serialize the suite. Hides the defect, costs lane time forever, and the bun timeout is not the binding one (the 30 s Playwright timeout fires first). Reject. Verify parallelism itself belongs to the open merge-verify-time chart.

## 4. Pitfalls

1. P1, coverage shrink: assets first requested by a post-load timer beyond the tick flush stop being captured, on both sides. A future site that lazy-loads a hero or font that way gets no byte comparison for it. Removed as a surprise by stating the completion contract in the file header comment ("load, plus every request started by then and its chained starts") and by the chained-fetch test in section 5. The blind spot itself is accepted and symmetric; networkidle only ever covered starts within 500 ms of quiet gaps anyway.
2. P2, one-sided capture race: an asset starting exactly at the drain check is recorded live but not candidate, producing a false "missing" diff against an innocent change. The tick-flush-and-recheck loop shrinks this window to starts that need more than one macrotask after the last finish. It cannot be zero for any finite wait, including today's.
3. P3, `requestfinished` lag: handlers can be empty before Chromium delivers `requestfinished`, so a digest is dropped if capture returns immediately. The tick flush must run after the handler set empties and before `captureRoute` returns, and the existing "URL capture equals dist capture" test catches a dropped shared.json because the disk-side expectation (`readDistRoute`) includes script fetch targets statically. (T2, deploy-core.test.ts `gate wiring: URL capture equals dist capture`, `readDistRoute`.)
4. P4, navigation-away pages: the tick flush runs `page.evaluate` on a page that may have navigated (the hung-request test navigates to /second mid-capture). The existing "capture resolves past a request the server never answers" test guards this; the flush must tolerate the same interrupted-navigation class the goto loop already handles, not add a new throw. (T2, deploy-core.test.ts, test at "capture resolves past a request".)
5. P5, genuinely hung asset in production: a real site asset that never answers now blocks to the 30 s bound and throws naming its URL, same fail-closed outcome as today, better message. No new failure class.
6. P6, speed: removing 500 ms of quiet per route per width makes every capture faster, including production join prep. No polling loop should be added; the drain awaits the existing handler promises.

## 5. Proposed leaf split

One leaf. The change is one function in one file plus tests in its existing test file, and the proof helpers (`serveHttp`, shared capture browser, fixture cases) already exist, so no machinery leaf is needed under the standing design lines (/home/ivan/.claude/skills/chart-issues/assets/standing-design.md, "Standing design lines").

L1, capture-load-wait: replace the networkidle wait in `captureRoute` with D1 O2 and D2 O1.

1. First step, timeboxed and scratch-only: run the section 1 instrumented loop. If it shows a repeatedly pending URL (M2), stop and return to the door with that evidence instead of shipping the swap.
2. Done criteria, each proven at the real browser boundary in deploy-core.test.ts:
   - C1, a page that keeps firing a fetch every 100 ms after load completes capture and records its normal asset. Red before (30 s networkidle timeout, deterministic), pass after. This is the red-first reproduction of the bug class.
   - C2, a fetch started from a load handler or a `.then` chain, answered after a short server delay, is recorded in `responses`. Deliberate break: `load` alone turns this red, which guards against D1 O1 regressions.
   - C3, existing capture tests pass unchanged, in particular "URL capture equals dist capture", "capture resolves past a request the server never answers", and the join prep family.
   - C4, `test:cf-workers-deploy` passes. Full `framework:verify` at merge is the lane proof, not leaf proof.
3. Out of scope: verify parallelism and duration (merge-verify-time chart), flaky-count aggregation by error signature (would be akrogon tooling, a seed candidate only), the per-width re-navigation, and any other skill's waits.
