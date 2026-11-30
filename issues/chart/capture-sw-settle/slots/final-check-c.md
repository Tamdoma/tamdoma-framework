# Focused final-shape check (slot C): capture-sw-settle

## `registration-signal.md` — 1a

1. **Contract break on `distDir` captures (`LOCAL_ORIGIN` is not a secure context):**
   - Code fact: `captureSite` (`unchanged-output.ts`) loads `distDir` sites at `LOCAL_ORIGIN = "http://192.0.2.1"`. In Chromium, `http://192.0.2.1` is not a secure context, so `navigator.serviceWorker` is `undefined`.
   - Impact: If `context.addInitScript` (`captureRoute`, `unchanged-output.ts`) wraps `navigator.serviceWorker.register` without guarding `navigator.serviceWorker` (or `typeof ServiceWorkerContainer !== "undefined"`), it throws before `globalThis.addEventListener("load", ...)` installs `__captureLoadDone`, breaking every `distDir` capture and live candidate build check.

2. **Proof (b) can miss the pending-entry branch, and `timedOut` can fire before `pageTask` syncs pending URLs:**
   - Code fact: In `captureRoute` (`unchanged-output.ts`), `timedOut` runs synchronously from `setTimeout` in Node and can only name pending `register()` URLs that a prior `pageTask()` round-trip already copied to Node. If `settleTimeout` fires before the first `pageTask()` resolves (e.g. a load handler blocks page tasks), Node's pending list is still empty.
   - Impact on Proof (b) (*"same with `/hold` held and a short `settleTimeout`, the text names `/sw.js`"*): if `/sw.js` is served normally (`200`), `register("/sw.js")` resolves in ~50–100 ms before a short `settleTimeout`, taking the *resolved-entry* refusal branch and never proving that a *pending* registration holds settle and appears in the bound message. Proof (b) should hold `/sw.js` (so `register()` stays pending) and ensure `pageTask()` observes it before `settleTimeout` fires.

3. **Init-script wrapper traps for the URL contract and Proof (c):**
   - Code fact: `deploy-core.test.ts` (`"capture rejects naming a registered service worker and settles every handler"`) asserts `<base>/sw.js`, while `navigator.serviceWorker.register(scriptURL)` receives a relative string or `URL` and may throw synchronously or return a rejected promise.
   - Impact: Resolve `new URL(String(scriptURL), document.baseURI).href` (guarded against malformed URLs); attach both handlers via one `.then(onFulfilled, onRejected)` on the returned promise and return the original promise unchanged so Proof (c)'s rejected `register()` neither creates a spurious page-side unhandled rejection nor hides the rejection from page code; read registrations across `page.frames()` in `pageTask()` alongside `__captureCounts`.

## `registration-signal.md` — 2a

no finding

## `failed-exit.md` — 1a

1. **Stated red-first proof risks false-green on main or deadlock after the fix:**
   - Code fact: In `captureSite` (`unchanged-output.ts`), `await context.close()` already runs in `finally` before `captureSite` rejects. On main, when `context.close()` rejects a real pending `page.evaluate` with `"Target page, context or browser has been closed"`, `cancelled()` rejects -> `settle()` rejects -> `navigate()` exits immediately *before* `captureSite` rejects, so a count of page calls issued *after* `captureSite` rejects is `0` on main (not red). Conversely, if the test spies on `page.evaluate` with an unreleased promise resolved only *after* `captureSite` rejects, then after 1a (`await navigate()` after `context.close()`) `captureSite` deadlocks because `context.close()` cannot reject the spy's manual promise.
   - Fix to the proof shape: Release the held `page.evaluate` spy inside a `context.close` wrapper (matching `deploy-core.test.ts`'s `"capture cancels a fetched response disposed during its own context close"`), resolving it (or rejecting with `"Execution context was destroyed"`, which matches `NAVIGATED_AWAY`). On main, uncancelled `settle()` / `navigate()` then issues a follow-up `page.evaluate` or width-`1440` `page.setViewportSize` (red on main); after 1a, `aborted` + `settleCancel()` ends `navigate()` with zero follow-up calls and no deadlock (green after).

2. **Three-point `aborted` check required inside `navigate()`:**
   - Code fact: In `captureRoute` (`unchanged-output.ts`), `settleCancel()` unblocks `cancelled(pageTask(), null)`, not `page.goto()` or `nav.text()`. If `aborted` is checked only at the top of `for (const width of WIDTHS)`, a `page.goto()` resolving right as `interception.failed` fires will still arm a fresh `setTimeout` (`timer`) and enter `settle()`, and an `"Execution context was destroyed"` close error will match `NAVIGATED_AWAY` and `continue` to width `1440`.
   - Impact: Check `if (aborted) return;` at loop entry, immediately after `page.goto()` (before arming `timer` / calling `nav.text()` / `settle()`), and before the `NAVIGATED_AWAY` `continue` in `catch`; register `navigatePromise` on `interception` so `captureSite`'s `finally` awaits it only **after** `await context.close()` (awaiting inside `captureRoute`'s `finally` would deadlock before close).
