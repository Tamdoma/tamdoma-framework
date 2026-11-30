# Final-shape check (B), 2026-11-29: capture-sw-settle picks

Reads only, no runs. All code facts are from `scripts/libraries/unchanged-output.ts` unless named. Items marked "unverified" rest on how Chromium and Playwright behave and need one single run by the leaf.

## registration-signal 1a

S1. Hides a real failure if the wrapper throws.
- Fact: dist captures run on `LOCAL_ORIGIN = "http://192.0.2.1"`, which is not a secure context, so `navigator.serviceWorker` is undefined there. The init script in `captureRoute` sets `globalThis.__captureCounts` and the fetch and XHR proxies in one function. `pageTask` returns `null` when `main.counts === undefined`, and `settle` accepts `pageSide === null` as quiet.
- Effect: a wrapper that touches `navigator.serviceWorker.register` without a presence check throws on every dist capture. If it sits before the counters, the counters are never installed and settle silently loses its scripted-request check.
- Shape fix: install the counters first, and wrap only when `navigator.serviceWorker` exists.

S2. Proof (c) is likely not "green on both", and the rejected case stays timing-dependent. Unverified.
- Fact: the binding keeps `onServiceWorker`, which calls `interception.fail` for any attached worker target. Playwright emits the context `serviceworker` event at target attach, and the worker's own script request passes through `context.route` (`CRServiceWorker` adds its session to the network manager as main, `playwright-core/lib/coreBundle.js`). That means the target exists before the script is fetched or evaluated.
- Effect: a `register()` that rejects because the script is a 404 or throws can still fire the event. Main then refuses, so (c) is red on main. After the fix the outcome depends on whether the event beats settle, which is the K1 timing race again, now inside a guard test.
- Shape fix: the event must not refuse on its own for a URL whose wrapper entry rejected. Decide at the settle boundary: a resolved entry refuses, a rejected entry is ignored along with its attach event, and an attached worker with no wrapper entry refuses.

S3. Proof (b) does not reach the pending branch.
- Fact: in (b) `/sw.js` is served at once, so `register()` resolves and the "resolved entries refuse" branch fires before the short bound. The branch "pending entries are named in the bound message" is the one that answers K1 (a worker slow to start), and no listed proof runs it.
- Shape fix: (b) holds the `/sw.js` response on the server with the event withheld. Main then says "did not settle ... /hold" and the fix names `/sw.js` as a pending registration.

S4. The bound message must not add a page call.
- Fact: the bound timer in `navigate` calls `settleCancel()` and builds its text synchronously from the Node-side `pending` map. Pending registrations live in the page.
- Effect: reading them inside the timer adds an unbounded page call after cancel.
- Shape fix: keep the entries from the latest `pageTask` answer on the Node side and build the text from that.

S5. Subframes.
- Fact: `pageTask` sums counters per frame with `frame.evaluate` and skips a frame that navigated away.
- Effect: a registration made in an iframe is seen only if the leaf reads entries per frame the same way. A frame that is gone loses its entries. `onServiceWorker` covers that case, which is one more reason for the S2 rule "attached with no entry refuses".

No contract break found in the binding text itself.

## registration-signal 2a

No finding. Gating `/sw.js` on the server seeing `/hold` is an event, not a clock, and the server seeing `/hold` means the route handler's `r.fetch` is in flight.

## failed-exit 1a

X1. The proof can hang after the fix unless the held call is the one inside `settle`.
- Fact: only `pageTask()` is wrapped by `cancelled()`, which resolves on `settleCancel()` even while the page call is still pending. `page.goto`, `nav.text()`, `page.setViewportSize` and the marker session calls are awaited bare.
- Fact: the proof is red on main only when the held call does not reject on close. A call Playwright rejects on close ends `navigate` at once on main, and zero later calls are counted.
- Effect: a test that holds `goto`, `nav.text()` or `setViewportSize` and releases it "after `captureSite` rejects" deadlocks on the fixed code, because `captureSite` now awaits `navigate()` first. It is red before and red after.
- Shape fix: the proof holds the `page.evaluate` inside `pageTask`, and the abort path calls `settleCancel()` before the await. State in the fork that the bare awaits still rely on Playwright rejecting on close.

X2. "Zero page calls after" needs the abort flag inside `pageTask`.
- Fact: after its main `page.evaluate` returns, `pageTask` loops `page.frames()` and calls `frame.evaluate` per subframe. That loop is not inside `settle`'s `while`, so "loops stop" as written does not cover it.
- Effect: on a page with iframes, a main evaluate that returns late is followed by frame calls after the abort. The proof page has no iframe, so the proof passes while the stated outcome is not met.
- Shape fix: check the flag before each `frame.evaluate`, or add an iframe to the proof page.

X3. Interaction with registration-signal 1a.
- Fact: under 1a the wrapper's entries reach Node only through `pageTask`. The failed-exit proof holds that same call.
- Effect: in that proof the refusal can only come from `onServiceWorker`. If S2 changes when the event refuses, the proof needs a refusal source that does not depend on the held call, for example a route handler failure (`asset fetch failed`).

No contract break found: a failure recorded before `closing` is set still reaches the caller, since `routeError ?? interception.firstFailure` is read after the new await.
