# Opening map (slot C): capture-sw-settle & emdash-start-flakes

Read-only baseline runs performed (no `systemd-run`, no edits):
- `bun test --isolate ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "capture rejects naming a registered service worker"` — pass in `120.22 ms` idle.
- `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts -t "startLocalEmDash listens on the requested origin"` — pass in `32.74 s` idle.

---

## Chart 1: `capture-sw-settle`

### 1. Likely causes

All red logs are gone (`akrogon log` returns `nomatch`), so every cause below is **direct code read (unproven against field failure text until the door's load probe captures a red)**.

- **C1 — Orphaned `navigate()`, uncancelled `settle()`/timer, and narrow disposal filter on `interception.failed` exit (race in product code + leaked async handle):**
  - Surface: `captureRoute`, `captureSite`, `handle`, `isContextDisposed`, `CONTEXT_DISPOSAL_ERRORS` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`.
  - Mechanism: `captureRoute` races `await Promise.race([navigate(), interception.failed])`. When `onServiceWorker` (or a failed `r.fetch` in `handle`) calls `interception.fail(...)`, `captureRoute` rejects immediately. Its `finally` removes listeners, **but never calls `settleCancel()`, never clears `navigate()`'s `settleTimeout` `timer`, never detaches `markerSession`, and never stops or awaits `navigate()`**. `captureSite`'s `finally` then runs `interception.closing = true`, `await context.close()`, and drains `interception.handlers` **without awaiting `navigate()`**.
  - Consequence: `navigate()` (and its `page.goto` / `nav.text()` / `settle()` / `pageTask()` / `markerSession.send`) stays live across `context.close()` and can continue after `captureSite` rejects. If `onServiceWorker` fires while `navigate()` is in `page.goto` and `goto` resolves before `context.close()`, `navigate()` arms a fresh 30 s `timer` and enters `settle()` after listeners were already removed; if `context.close()` destroys the execution context mid-await, `NAVIGATED_AWAY` matches `"Execution context was destroyed"` and `navigate()` loops to width `1440` on the closing page. Separately, `isContextDisposed` matches only three Playwright strings (`"Request context disposed"`, `"Response has been disposed"`, `"Target page, context or browser has been closed"`); if an aborted streaming `r.fetch` (`/hold`, `/slow.js`) rejects during `context.close()` with another transport message (e.g. `"aborted"` / `"socket hang up"`), `handle` enters the fallback `r.fulfill({ status: 500 })` path.
  - Why this fits the flip pattern: only two `expectNoUnhandledRejection()` tests in `deploy-core.test.ts` exit `captureRoute` via `interception.failed` while holding an open streaming response — `"capture rejects naming a registered service worker and settles every handler"` (5 flips since Nov 24) and `"capture reset asset rejects naming its URL and settles every handler"` (flip Nov 23). The other two `expectNoUnhandledRejection()` tests fail via `timedOut`, which calls `settleCancel()` and `clearTimeout(timer)` before returning.

- **C2 — 30 s settle/navigation/hook budgets starved by concurrent lanes (starvation by neighbouring lanes):**
  - Surface: `DEFAULT_SETTLE_TIMEOUT_MS` (`30_000`) and hardcoded `page.goto` `timeout: 30_000` in `unchanged-output.ts`; `beforeEach` on `sharedCaptureBrowser` in `deploy-core.test.ts`; `test:cf-workers-deploy` (`--parallel=3 --timeout=30000`) in `package.json` (`framework:core-lane-a` inside 13-lane `framework:verify:core`).
  - Mechanism: The SW test passes no `settleTimeout` override (unlike the dist capture test in the same file that passes `settleTimeout: 45_000`) and holds `/hold` open permanently, so `settle()` can never finish until Chromium initializes SW storage, routes `/sw.js` through `context.route`, starts the SW thread, and emits `serviceworker`. Under 13-lane saturation plus `--parallel=3` running `emdash-build-site.test.ts` (~1.2 GB / 68 k tmpfs files per commit `761e7e1e5e`), either `page.goto` or `DEFAULT_SETTLE_TIMEOUT_MS` timing out at 30 s causes `captureSite` to reject without the `/sw.js` URL, failing `expect(message).toContain(served.url + "/sw.js")`. Likewise `beforeEach` has no explicit hook timeout, inheriting `--timeout=30000`; a slow `newContext()`/`close()` (or browser relaunch) kills the test and `sharedCaptureBrowser`.

- **C3 — Uncoordinated `/sw.js` vs `/hold` race and cleanup gap in the test (race inside the test, secondary):**
  - Surface: `"capture rejects naming a registered service worker and settles every handler"` and `expectNoUnhandledRejection` in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
  - Mechanism: `<script>navigator.serviceWorker.register("/sw.js"); fetch("/hold");</script>` races `/sw.js` against `/hold` without proving `holdRes` was ever reached; `holdRes?.end("released")` sits outside `finally`; `expectNoUnhandledRejection()` uses `process.once` over 10 `setTimeout(0)` ticks. Secondary amplifier rather than a standalone cause.

### 2. Forks

- **F1.1 — Terminating `navigate()` and handlers on `interception.failed` in `unchanged-output.ts`:**
  - **1.1a (pick):** Add an explicit abort path in `captureRoute` + `captureSite`: on `interception.failed` (or `captureRoute` `finally`), set `aborted = true`, call `settleCancel()`, clear the settle `timer`, detach `markerSession` (swallowing disposal errors), exit the width loop when `aborted`, and await `navigate().catch(() => undefined)` in `captureSite`'s `finally` after `context.close()` alongside `interception.handlers`. In `handle`, treat any rejection thrown while `interception.closing` is true as shutdown cancellation instead of attempting fallback `r.fulfill({ status: 500 })`.
    - *Reason & cost:* Small, local edit in `unchanged-output.ts`; eliminates orphaned `navigate()`, dangling timers, CDP session leaks, and late rejections after `captureSite` returns, with zero weakening of production gate semantics.
    - *Could break/invite:* Swallowing `navigate()` errors must be conditioned on `interception.closing` / `firstFailure` already being set so a genuine `navigate()` failure is never hidden.
  - **1.1b:** Call `context.unroute("**/*")` before `context.close()`.
    - *Cost/breakage:* `unchanged-output.ts` already documents that unrouting fallback-continues in-flight handlers and triggers `"Route is already handled!"`. Rejected.
  - **1.1c:** Test-only change (leave `unchanged-output.ts` untouched).
    - *Cost/breakage:* Leaves the real orphaned-`navigate()` product bug live for both `settles every handler` tests and live deploys.

- **F1.2 — Load-starvation budget adjustment (gated on door probe confirming C2):**
  - **1.2a (pick):** Only if the door's `CPUQuota=15%` probe reproduces a 30 s `settleTimeout`, `page.goto`, or `beforeEach` timeout (not C1), add a measured-floor explicit timeout to `beforeEach` and (if needed) pass a measured `settleTimeout` on the SW test, keeping `DEFAULT_SETTLE_TIMEOUT_MS = 30_000` unchanged (Signpost 2a).
    - *Reason & cost:* Honors Signpost 2a and preserves the `DEFAULT_SETTLE_TIMEOUT_MS` contract test.
  - **1.2b:** Drop `--parallel=3` from `test:cf-workers-deploy` unconditionally.
    - *Cost/breakage:* Slows `framework:core-lane-a` on every verify without proof that parallelism caused the flip.

- **F1.3 — Deterministic ordering inside the SW test (`deploy-core.test.ts`):**
  - **1.3a (pick):** Gate `/sw.js` delivery on `/hold` already being in flight (assert `holdRes !== undefined`) and move `holdRes?.end("released")` into `finally`.
    - *Reason & cost:* Guarantees the test always exercises concurrent handler draining rather than letting `/sw.js` win before `/hold` starts.
  - **1.3b:** Leave `/sw.js` and `/hold` racing.
    - *Cost/breakage:* Retains a silent no-op path for the handler-drain assertion.

### 3. Pitfalls & mitigations

- **Swallowing genuine `handle` or `navigate` errors:** Only suppress shutdown errors after `interception.closing = true` inside `captureSite`'s `finally` once `routeError ?? interception.firstFailure` is recorded.
- **Breaking `DEFAULT_SETTLE_TIMEOUT_MS` check:** `deploy-core.test.ts` pins `DEFAULT_SETTLE_TIMEOUT_MS === 30_000` (commit `0e1b6a481b`). Do not alter it unless production captures require it.
- **Leaking Chromium on failure:** Keep `sharedCaptureBrowser` (or `launchTestBrowser` from `_shared/libraries/browser-owner`) and verify zero surviving browser processes after the suite.

### 4. Family members

- `"capture rejects naming a registered service worker and settles every handler"` (`deploy-core.test.ts`, 5 flips since Nov 24)
- `"capture reset asset rejects naming its URL and settles every handler"` (`deploy-core.test.ts`, flip 2026-11-23)
- All `captureSite` callers: `deploy-core.ts` live unchanged-output gate and the `sharedCaptureBrowser` capture suite in `deploy-core.test.ts` (including both `capture enforces its settle bound...` cases using `expectNoUnhandledRejection`).

### 5. Proof & door charting probe

- **Door charting probe:** Run `test:cf-workers-deploy` (or `deploy-core.test.ts` capture block alongside the other `--parallel=3` files) under `systemd-run --user --scope -p CPUQuota=15%` to capture the real failure text and distinguish C1 (late unhandled rejection / wrong error during shutdown) from C2 (30 s `settleTimeout` / `page.goto` / `beforeEach` timeout).
- **Deterministic red-first leaf proof:**
  - For C1: Hold `pageTask()` (or delay `nav.text()` / `page.evaluate`) while `onServiceWorker` fires so `interception.failed` deterministically wins `Promise.race` while `navigate()` is still active; assert `captureSite` does not reject until `navigate()` and every handler have settled, no settle timer remains armed, and `expectNoUnhandledRejection()` sees zero late rejections. Red on main, green after.
  - For C2 (only if door probe reproduces 30 s starvation): Record base-red / head-green durations under `CPUQuota=15%` per `full-suite-load-flakes/forks/suite-floors.md`.

### 6. Leaf split & open-leaf overlap

- **1 leaf** (`capture-sw-settle`): owns `unchanged-output.ts` and `deploy-core.test.ts` (plus `package.json` only if the door probe proves lane-parallelism starvation).
- **Overlap (`akrogon status`):** Only `emdash-static-parity/static-head-and-urls` is active (phase `merge`); `production-compare` and `seed-fits-emdash` are `merged`. Zero overlap with `dev-cf-workers-deploy`.

---

## Chart 2: `emdash-start-flakes`

### 1. Likely causes

First, note a key timeline split from `git log` + `akrogon flaky`: **4 of the 7 post-Nov-19 flips** (`2026-11-24` x2, `2026-11-25` x2) were `"startLocalEmDash rejects at its deadline and leaves no child on the port"` (`local-dev-deadline.test.ts`). Commit `281bc01bfa` (`2026-11-25T22:27Z`, *"Wait for the EmDash process group on startup failure"*) added `hasLiveGroupMembers` polling to `stopChild()`, and that test has had **0 flips since Nov 25**. The **still-live flips** are `"startLocalEmDash listens on the requested origin when the project already has a server"` (`2026-11-28`, after `281bc01bfa`), `"startLocalEmDash resolves after listen on 127.0.0.1 and localhost"` (`2026-11-24`), and `(script) test:e2e:emdash-kit` (`2026-11-24`).

All red logs are gone (`akrogon log` returns `nomatch`), so causes below are **direct code read + idle timing (`32.74 s`) + Nov 19 merge logs (`emdash-start-deadline/review-B.md`, section `2026-11-19 merge attempt`)**, unproven against field failure text until the door's load probe captures a red:

- **E1 — Multi-start test/hook timeout (`300_000` ms) is mathematically tighter than `fixture()` + two sequential `240_000` ms starts (starvation by neighbouring lanes + test budget defect):**
  - Surface: `local-dev.test.ts` (`resolves after listen on 127.0.0.1 and localhost`, `listens on the requested origin when the project already has a server`), `local-dev-replace.test.ts` (`a same-port restart waits for the replacement Astro server`), `e2e.spec.ts` (`test.beforeAll` with `testInfo.setTimeout(300_000)` + `pollUntil` `120_000` ms), `LOCAL_EMDASH_START_DEADLINE_MS` (`240_000` ms) in `kit/emdash/local-dev.ts`.
  - Mechanism: `LOCAL_EMDASH_START_DEADLINE_MS` was sized at `240_000` ms for **one** cold start under `CPUQuota=15%`. Yet all four cases run `createFixtureRoot` (`bun install --backend=copyfile --frozen-lockfile`) **plus two sequential `startLocalEmDash` starts** (up to `480 s` of start budget alone, plus `stop()`, `pollUntil`, and `dispose()`) inside a single `300_000` ms timeout. Our read-only idle run of `listens on the requested origin when the project already has a server` took **32.74 s completely idle**; under 13-lane `framework:verify:core` contention (`rest-a` runs `test:emdash-kit` then `test:e2e:emdash-kit` alongside `hooks:selftest --parallel=8`, `test:cf-workers-deploy --parallel=3`, `audit-satellite-network:unit --parallel=4`), a ~9–10x slowdown pushes a healthy two-start test over 300 s.

- **E2 — `server.stop()` and `--force` replacement delegate to Astro's single-PID `stopExistingServer`/`killDevServer`, leaking `workerd`/descendants and racing `.wrangler/state` (race in product code + leaked handle/process):**
  - Surface: `startLocalEmDash` and its returned `stop()` in `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` (and mirror `test/emdash-kit/site/src/emdash/local-dev.ts`); Astro's `killDevServer` (`node_modules/astro/dist/core/dev/lockfile.js`) and `stopExistingServer` (`node_modules/astro/dist/cli/server.js`).
  - Mechanism: Both Astro shutdown helpers send `SIGTERM` to **`data.pid` only** (not `-pgid`), wait `GRACEFUL_SHUTDOWN_TIMEOUT` (`5000` ms), send `SIGKILL` to **`data.pid` only**, **do not wait for `data.pid` or its child `workerd`/`miniflare` processes to exit**, and immediately unlink `.astro/dev.json`. Meanwhile `startLocalEmDash` overwrites `.emdash/wrangler.local.jsonc` and truncates `.astro/dev.log` **before** the previous server has stopped. Under load, if graceful shutdown exceeds 5 s, Astro kills only the Astro parent while `workerd` survives holding `.wrangler/state` (same `localId`: `"kit-existing-1"` in `already has a server`, `"e2e-kit-1"` in `e2e.spec.ts`), holding the port on same-port replace, or racing `root.dispose()`. Note commit `281bc01bfa` fixed process-group draining *only* in `stopChild()` (startup failure), not in `server.stop()` or replacement starts.

- **E3 — TOCTOU `freePort()` + Vite `strictPort: false` silently shifts ports, turning a collision into a 240 s hang (race in test + product code):**
  - Surface: `freePort()` in `local-dev.test.ts`, `local-dev-deadline.test.ts`, `local-dev-replace.test.ts`, `e2e.spec.ts`; `ownsDevLock` in `kit/emdash/local-dev.ts`; `createContainer`/`startContainer` in `node_modules/astro/dist/core/dev/container.js`.
  - Mechanism: `container.js` calls `vite.createServer({ server: { host, headers, open, allowedHosts, port } })` and `viteServer.listen(port)` **without `strictPort: true`**. Every test closes its `freePort()` probe socket 5–60 s before Vite binds the port. If another parallel verify lane claims that ephemeral port in the gap (or `killDevServer`'s unwaited `SIGKILL` hasn't released the port on a same-port replace), Vite silently binds `port + 1` and writes `port + 1` to `.astro/dev.json`. `ownsDevLock(lockPath, port, proc.pid)` sees `lock.port !== port` and returns `false` until the full `240_000` ms deadline or `300_000` ms test timeout fires.
  - Secondary readiness gap: `startLocalEmDash` resolves on TCP `accepts(port)` without `answersHttp(port)` (unlike its twin `startProductionEmDash`), so `e2e.spec.ts`'s immediate unretried `fetch("/_emdash/api/setup/dev-bypass?token=1")` can hit a listening socket before HTTP responds cleanly.

### 2. Forks

- **F2.1 — Process-group teardown on `server.stop()` and replacement starts in `kit/emdash/local-dev.ts`:**
  - **2.1a (pick):** Keep `bunx astro dev stop` inside `server.stop()` (preserving Astro lock cleanup and `astro dev status`), **then** kill any remaining members of `-proc.pid` (`SIGKILL`) and wait until `!hasLiveGroupMembers(proc.pid)` before removing `configPath`. Before spawning a replacement in `startLocalEmDash`, inspect `.astro/dev.json`: if a live Astro process exists in another PGID (`pgid > 0 && pgid !== selfPgid`), stop it (`astro dev stop` + drain its PGID) **before** rewriting `.emdash/wrangler.local.jsonc` and spawning the new child. Use only Node stdlib (`node:child_process`, `node:fs/promises`, `node:timers/promises`).
    - *Reason & cost:* Removes E2 completely for `stop()` and replacement starts, stays compatible with `e2e.spec.ts`'s Node shim, and keeps `astro dev status`/`stop` contracts intact.
    - *Could break/invite:* Must guard `pgid !== selfPgid` so a corrupted lockfile never signals the test runner's own process group.
  - **2.1b:** Leave replacement and `stop()` to Astro's built-in `killDevServer`/`stopExistingServer`.
    - *Cost/breakage:* Leaves Astro's 5 s single-PID `SIGKILL`-without-wait bug and `.wrangler/state` races unaddressed.

- **F2.2 — Fast-fail on port shift vs silent wait in `ownsDevLock` / `startLocalEmDash`:**
  - **2.2a (pick):** In `startLocalEmDash`'s readiness loop, inspect `.astro/dev.json` for our `proc.pid` process group: if our child wrote a lock with `lock.port !== port`, stop the child and reject immediately naming both requested and bound ports (removing the 240 s silent hang). Optionally also align `startLocalEmDash` with `startProductionEmDash` by checking `answersHttp(port)` after `ownsDevLock && accepts(port)` (accepting any HTTP status, compatible with `e2e.spec.ts`'s unseeded 500).
    - *Reason & cost:* Turns any port-steal or un-released port collision into an instant, truthful diagnostic and closes the TCP-vs-HTTP gap on `e2e.spec.ts`.
    - *Could break/invite:* If `answersHttp` hits `/` on `local-dev.test.ts` before the test's own `fetch(server.origin + "/")`, verify no test asserts zero prior requests (none do).
  - **2.2b:** Add `vite.server.strictPort = true` to `kit/emdash/pattern-emdash-astro-config.mjs` and `test/emdash-kit/site/astro.config.mjs`.
    - *Cost/breakage:* Wider surface (touches Astro config pattern copied to consumer sites; check overlap with `static-head-and-urls`). Prefer 2.2a in `local-dev.ts` first, and add `strictPort` only if the door probe shows port collisions in verify.

- **F2.3 — Two-start test/hook timeout budgets (`local-dev.test.ts`, `local-dev-replace.test.ts`, `e2e.spec.ts`) — gated on door probe:**
  - **2.3a (pick):** Keep `LOCAL_EMDASH_START_DEADLINE_MS = 240_000` (pinned by `local-dev-deadline.test.ts`). Measure the `CPUQuota=15%` floor of the two-start cases in the door probe (Signpost 2a). For tests that inherently start two servers sequentially (`already has a server`, `same-port restart`, `e2e.spec.ts` `beforeAll`), size their explicit per-test/hook timeout from that measured floor so the outer timeout exceeds two valid starts + fixture install. For `resolves after listen on 127.0.0.1 and localhost`, either size its per-test timeout the same way (preserving `fixture-dispose.test.ts`'s `allocating.length === 3` invariant) or split `127.0.0.1` and `localhost` into two single-start tests and update `fixture-dispose.test.ts` explicitly.
    - *Reason & cost:* Directly fixes E1 under Signpost 2a without adding a global `--timeout` or weakening any deadline.
  - **2.3b:** Add a suite-wide `--timeout` to `test:emdash-kit` in `package.json`.
    - *Cost/breakage:* Masks slow regressions in fast unit tests and does not fix Playwright's `e2e.spec.ts` `beforeAll`. Rejected.

- **F2.4 — `startProductionEmDash` parity in `kit/emdash/local-dev.ts`:**
  - **2.4a (pick):** Share the hardened `stopProcessGroup` / `hasLiveGroupMembers` helper between `startLocalEmDash` and `startProductionEmDash` (Signpost 1a). No behavior change to `startProductionEmDash`'s build/wrangler contract.
  - **2.4b:** Leave `startProductionEmDash` with its duplicated inline `stopChild`.
    - *Cost/breakage:* Diverging shutdown logic inside the same file.

### 3. Pitfalls & mitigations

- **Node shim breakage in `test:e2e:emdash-kit`:** Commit `d12017a6a2` broke merge when `Bun.sleep` entered `local-dev.ts` (Playwright's `e2e.spec.ts` shims only `Bun.write`, `Bun.spawn`, `Bun.spawnSync`). *Mitigation:* Use only `node:*` modules in all edits to `local-dev.ts` and run `bun run test:e2e:emdash-kit` as a leaf check.
- **Mirror drift:** `local-dev.test.ts` (`kit copy is byte-identical`) fails if `kit/emdash/local-dev.ts` and `test/emdash-kit/site/src/emdash/local-dev.ts` differ. *Mitigation:* Sync both in the same commit.
- **`fixture-dispose.test.ts` static checks:** Asserts `local-dev.test.ts` has exactly 3 `fixture()` tests, no `afterAll`/`afterEach`, and `dispose()` after `.stop()`. *Mitigation:* Preserve that structure or update `fixture-dispose.test.ts` with a `Test-Change` trailer if splitting a test.
- **`local-dev-deadline.test.ts` pinned default & `31_000` ms ceiling:** Keep `LOCAL_EMDASH_START_DEADLINE_MS = 240_000`; check under `CPUQuota=15%` whether `rejectedAfterMs < CONFIG_WAIT_MS` still has comfortable headroom after `281bc01bfa`'s `hasLiveGroupMembers` loop.
- **Overlap with active open leaf `static-head-and-urls`:** Owns `test/emdash-kit/e2e.spec.ts`, `adapters.test.ts`, `worker-redirects.test.ts` (currently in `merge` phase). *Mitigation:* See Leaf split below.

### 4. Family members

- `startLocalEmDash listens on the requested origin when the project already has a server` (`local-dev.test.ts`, flip 2026-11-28)
- `startLocalEmDash resolves after listen on 127.0.0.1 and localhost` (`local-dev.test.ts`, flips 2026-11-19, 2026-11-24)
- `a same-port restart waits for the replacement Astro server` (`local-dev-replace.test.ts`)
- `startLocalEmDash resolves a start slower than 30 s and stop leaves no server` & `startLocalEmDash rejects at its deadline and leaves no child on the port` (`local-dev-deadline.test.ts`)
- `test:e2e:emdash-kit` (`e2e.spec.ts`, flip 2026-11-24; 3 `startLocalEmDash` calls, 2 inside `beforeAll`)
- `startProductionEmDash` (`kit/emdash/local-dev.ts`, merged 2026-11-29).

### 5. Proof & door charting probe

- **Door charting probe:**
  1. Run `local-dev.test.ts` (the two multi-start cases), `local-dev-replace.test.ts`, and `local-dev-deadline.test.ts` under `systemd-run --user --scope -p CPUQuota=15%`, recording wall times and exact failure text (distinguishing `timed out after 300000ms` [E1], `.wrangler/state` / orphan `workerd` failure on replace/stop [E2], port-shift hang [E3], or `rejectedAfterMs < 31000` failure).
  2. Run `bun run test:e2e:emdash-kit` under `systemd-run --user --scope -p CPUQuota=15%` to measure `beforeAll` wall time and confirm whether `300_000` ms `beforeAll` or `dev-bypass` fetch fails.
- **Deterministic red-first leaf proofs:**
  - For E2 (`stop()` + replacement PGID drain): Start a real/stub server in a fixture that spawns a child in the same process group ignoring `SIGTERM` (simulating a slow `workerd` surviving Astro's 5 s `killDevServer` window); assert zero processes remain in that project dir / PGID after `server.stop()` and before replacement startup proceeds. Red on main, green after.
  - For E3 (port-mismatch fast-fail): Hold the requested `port` with a local TCP listener before calling `startLocalEmDash({ port, deadlineMs: 60_000 })`; main hangs until `deadlineMs` while Vite shifts to `port + 1` (red); after the fix, `startLocalEmDash` rejects promptly naming both ports and leaves no live child (green).
  - For E1 (measured-floor budget, if door probe confirms 300 s starvation): Base-red / head-green under `CPUQuota=15%` with measured durations recorded per `suite-floors.md`.

### 6. Leaf split & open-leaf overlap

- **Check `akrogon status` at handoff:** `emdash-static-parity/static-head-and-urls` is already in phase `merge` (`land`) and owns `e2e.spec.ts`, `adapters.test.ts`, and `worker-redirects.test.ts` (`production-compare` and `seed-fits-emdash` are already `merged`).
  - **If `static-head-and-urls` is still open at handoff — 2 leaves:**
    1. `emdash-start-launcher`: `kit/emdash/local-dev.ts`, `test/emdash-kit/site/src/emdash/local-dev.ts`, `test/emdash-kit/local-dev.test.ts`, `test/emdash-kit/local-dev-replace.test.ts`, `test/emdash-kit/local-dev-deadline.test.ts` (and `fixture-dispose.test.ts` only if a test is split). **Zero overlap with `static-head-and-urls`; dispatches immediately.**
    2. `emdash-e2e-start-budget` (only if door probe confirms `e2e.spec.ts` `beforeAll` needs a budget edit): `test/emdash-kit/e2e.spec.ts`, `blocked-by` `emdash-static-parity/static-head-and-urls` (and `emdash-start-launcher` if it relies on `answersHttp`).
  - **If `static-head-and-urls` has merged before handoff — collapse into 1 leaf** covering `local-dev.ts`, its mirror, `local-dev*.test.ts`, and `e2e.spec.ts`.
