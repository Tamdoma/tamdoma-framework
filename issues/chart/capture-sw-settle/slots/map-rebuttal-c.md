# Map rebuttal (slot C)

## Evidence

no disagreement

## capture-sw-settle

### 1. Q1 option `1a`
> `- Q1 how the capture learns of a registration: 1a count navigator.serviceWorker.register in the existing init script beside the fetch/XHR counters, read in pageTask, keep onServiceWorker as a second source, and let a seen registration win over the settle-bound message (B); 1b measured-floor bounds only if the probe shows a 30 s timeout (C 1.2a); 1c test-only (rejected by B,C).`

- **Fact & evidence:**
  1. `deploy-core.test.ts` (`"capture rejects naming a registered service worker and settles every handler"`) asserts `expect(message).toContain(served.url + "/sw.js")` against `"service worker registered during capture: <baseUrl>/sw.js"` (`unchanged-output.ts`, `onServiceWorker`). A counter beside `__captureCounts` has no URL; `register()` typically receives a relative string (`"/sw.js"`) or `URL` object that must be resolved against `document.baseURI`.
  2. Proxying `navigator.serviceWorker.register` fires synchronously at call time, before Chromium fetches, validates, or installs the worker. A call that rejects (404, bad MIME type, CSP, invalid scope) never registers a service worker, yet `1a` would reject the capture anyway — changing the production deploy gate (`unchanged-output.ts`) in violation of Signpost 4a (never alter/weaken production semantics into false halts).
  3. Because `pageTask` runs on the first macrotask after `commit`, `1a` rejects before Chromium emits `context.on("serviceworker")`, so the existing SW test stops exercising `onServiceWorker` at all.
  4. If the queued `CPUQuota=15%` probe reproduces a `page.goto` (`timeout: 30_000`) or `deploy-core.test.ts` `beforeEach` (`--timeout=30000`) timeout, `pageTask` never runs before the failure.
- **What the leaf would get wrong if built as written:** It would either fail the URL assertion (if built as a count), introduce false-positive deploy halts on rejected `register()` calls, stop testing the real `onServiceWorker` listener, and miss `page.goto` / `beforeEach` starvation if that is the field failure. (If `K1b` is addressed at all, track *in-flight* `register()` promises in the init script so `settle()` simply refuses to declare quiet while a `register()` promise is pending — letting real registrations reach `onServiceWorker` with zero false positives on rejected calls.)

### 2. Q3 A's rider on `Q1a`
> `- Q3 test order: 3a gate /sw.js on /hold in flight, end in finally (C 1.3a); with Q1a the order no longer decides the outcome (A).`

- **Fact & evidence:** In `deploy-core.test.ts`, the page executes `navigator.serviceWorker.register("/sw.js"); fetch("/hold");`. Under `Q1a`, `pageTask` observes the synchronous `register()` call immediately after `commit` — *faster* than waiting for `/sw.js` fetch + SW thread attach, and potentially before `/hold` even reaches `served` (`holdRes = res`) and enters `interception.handlers`.
- **What the leaf would get wrong if built as written:** Skipping `Q3 3a` because of `Q1a` makes it *more* likely that `holdRes` is still `undefined` when `captureSite` rejects, silently turning the `"and settles every handler"` half of the test into a no-op.

### 3. Q2 option `2b` (and C1 dismissal via `unhandledRejection` alone)
> `- C1, orphaned work on the failed exit: captureRoute returns through interception.failed without settleCancel(), without clearing the settle timer, and captureSite never awaits navigate(); the settle loop keeps calling a closing page (C). B found no uncaught promise on that path and logged no late rejection (B).`
> `- Q2 the failed exit: 2a on interception.failed call settleCancel(), clear the timer, stop the width loop and await navigate() after context.close(), swallowing only errors after closing is set (C 1.1a); 2b leave it until a probe shows a late rejection (B F3).`

- **Fact & evidence:** `Promise.race([navigate(), interception.failed])` attaches a rejection handler to `navigate()`, which explains why B's `unhandledRejection` logger saw nothing even though `navigate()` is still orphaned. Direct code read of `captureRoute`, `captureSite`, and `handle` (`unchanged-output.ts`) still confirms three real teardown defects on the `interception.failed` path: (i) `captureRoute`'s `finally` never calls `settleCancel()`, never clears the 30 s `timer`, and never detaches `markerSession`; (ii) `captureSite` never awaits `navigate()`, so if `interception.failed` fires during `page.goto` or `pageTask`, `navigate()` can enter `settle()` after listeners were removed or match `"Execution context was destroyed"` against `NAVIGATED_AWAY` and loop to width `1440` on the closing page; (iii) `isContextDisposed` matches only three error strings, so other close-induced transport errors on a streaming `r.fetch` still invoke fallback `r.fulfill({ status: 500 })`.
- **What the leaf would get wrong if built as written:** Taking `2b` uses the wrong symptom (`unhandledRejection` only) to leave a confirmed product teardown race and dangling timer in `unchanged-output.ts` for both `"settles every handler"` tests and live deploys.

## emdash-start-flakes

### 4. E1 test count and missing `local-dev-replace.test.ts` inner deadline / `e2e.spec.ts` hook
> `- E1, test budget: three tests make two starts inside one 300 s bun timeout while one start's measured floor under 15% is 62-109 s and the first fetch costs about 2.5x a start (B,C).`

- **Fact & evidence:** There are **four** two-start `300_000` ms callers, not three:
  1. `local-dev.test.ts` (`startLocalEmDash resolves after listen on 127.0.0.1 and localhost`)
  2. `local-dev.test.ts` (`startLocalEmDash listens on the requested origin when the project already has a server`)
  3. `local-dev-replace.test.ts` (`a same-port restart waits for the replacement Astro server`), which **also** hardcodes `deadlineMs = 120_000` on its replacement start — half of `LOCAL_EMDASH_START_DEADLINE_MS` (`240_000`) and barely above a single 15% start floor (`62-109 s`)
  4. `e2e.spec.ts` (`test.beforeAll`, `testInfo.setTimeout(300_000)`), which runs `createFixtureRoot` + two `startLocalEmDash` calls + `dev-bypass` fetch + `pollUntil(..., 120_000)` (`test:e2e:emdash-kit` flipped 4x total, including Nov 24).
- **What the leaf would get wrong if built as written:** Fixing only three `bun test` timeouts leaves `local-dev-replace.test.ts`'s `120_000` ms inner `deadlineMs` and `e2e.spec.ts`'s `300_000` ms `beforeAll` hook exposed to the exact same load flake.

### 5. Q1 option `1a` missing `finally` and self-PGID guard
> `- Q1 success-path stop: 1a astro dev stop first, then end and wait for the process group with the existing stopChild code, then remove the config; also stop a live server from another group before a replacement start (B G1, C 2.1a); 1b leave it.`

- **Fact & evidence:** In `kit/emdash/local-dev.ts`, `server.stop()` currently throws immediately when `bunx astro dev stop` exits non-zero (`if (!stop.success) throw ...`). Running the process-group kill/wait and `rm(configPath)` sequentially after `astro dev stop` without a `try/finally` skips process-group teardown whenever `astro dev stop` fails. Likewise, killing a live server's PGID read from `.astro/dev.json` before a replacement start without checking `pgid > 0 && pgid !== selfPgid` risks sending `SIGKILL` to the test runner's own process group if a stale lockfile ever matches it.
- **What the leaf would get wrong if built as written:** A failing `astro dev stop` would still leak `workerd` and `.emdash/wrangler.local.jsonc`, and an unguarded replacement `-pgid` kill could abort the test runner itself.

### 6. Q4 extras — `answersHttp` after accept (retracting C's earlier suggestion)
> `- Q4 extras: G5 delete the 31 s line (B) against "quiet since 281bc01bfa" (C); G6 the launcher error carries the dev-log tail (B); 2.4a startProductionEmDash shares the hardened helper (C; B says it already stops by group); answersHttp after accept (C).`

- **Fact & evidence:** `E1` establishes that on `astro dev`, the first HTTP fetch costs ~2.5x a start (~150–250 s under `CPUQuota=15%` due to cold Vite SSR compilation), whereas `answersHttp(port)` in `kit/emdash/local-dev.ts` uses `AbortSignal.timeout(5000)`. That works for `startProductionEmDash` (prebuilt `wrangler dev`), not for `astro dev`.
- **What the leaf would get wrong if built as written:** Calling `answersHttp(port)` inside `startLocalEmDash`'s 200 ms readiness loop would abort every 5 s during cold Vite SSR compilation, flood the dev server with aborted requests, and introduce a new 240 s timeout flake under load. Drop `answersHttp` from `startLocalEmDash`.

### 7. Leaves — B's split (`M1 launcher stop + M2 test budgets`)
> `Leaves: launcher leaf (local-dev.ts, its byte-identical site copy, local-dev*.test.ts) and, only if needed, an e2e.spec.ts leaf blocked by static-head-and-urls (C); or M1 launcher stop + M2 test budgets (B).`

- **Fact & evidence:** Both M1 and M2 modify `local-dev.test.ts` and `local-dev-replace.test.ts` (M1 adds stop/replace/port proofs; M2 adjusts budgets/splits tests and updates `fixture-dispose.test.ts`, where *both* `"no fixture folder is removed in a hook"` and `"servers stop before the fixture folder is removed"` assert `expect(allocating.length).toBe(3)`).
- **What the leaf would get wrong if built as written:** Splitting M1 and M2 across two leaves either creates merge conflicts on `local-dev*.test.ts` or forces a `blocked-by` edge and two full merge-verify cycles on the same files. Split only along the real open-leaf boundary (`emdash-static-parity/static-head-and-urls` owning `e2e.spec.ts`).

## Where slots differ

Covered in the disagreements above (A1 Q1/Q2/Q3; A2 E1/Q1/Q4 `answersHttp`/leaf split). No additional disagreement on A2 `G5` (deleting the 31 s wall-clock line is safe if the leaf proves an ignored `deadlineMs` still fails `expect(error).toBeInstanceOf(Error)` once the 31 s server listens), `G6` (dev-log tail in launcher error), or `2.4a` (DRY helper sharing with `startProductionEmDash`).
