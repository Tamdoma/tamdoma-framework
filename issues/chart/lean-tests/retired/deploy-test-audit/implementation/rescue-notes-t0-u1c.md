# Rescue notes T0-U1c — capture refusal-case timeout flakes

Scope: the two rescued cases in lines 7709-12553 of `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. Both exercise the capture's failure path: the capture is expected to refuse a service-worker registration quickly (observed refusal cost is well under 300ms idle), and both were rescued with `timeout=yes` on the first-run leg — meaning the run hit the test's own 300000ms ceiling, not an assertion mismatch.

Rescue-pack rows (copied):

- `capture rejects naming a registered service worker and settles every handler` (line 10552): rescued 3x — 2026-11-24 (timeout=no), 2026-11-28 (timeout=yes), 2026-11-29 (timeout=yes); first-run logs are gone (leaf migration), timeout metadata survives.
- `capture refuses a module worker that registers only with its options` (line 11058): rescued 1x — 2026-12-01 (timeout=yes); first-run log gone.

Note on the 2026-11-24 instance: it predates the capture-sw-settle rewrite (landed 2026-11-29, commits `960a087878`/`37f97fc1a2`/`622b322151`/`4513291bac`/`be77b7cccd`), which restructured this exact machinery (registration refusal moved to the settle boundary, CDP order markers, unhandled-rejection hardening). Only the two timeout-marked instances (11-28, 11-29) and the 12-01 instance are evidence against the current harness.

## Shared mechanism: both cases die in the same place

Both tests are refusal cases. The capture must (1) observe the registration, (2) reject with the sw URL, (3) tear down: `context.close()`, drain of in-flight route handlers, `navigate` await. The teardown is where unbounded time can hide, and the teardown is identical in both cases: each fixture holds at least one request open forever (`/hold` in the first case — `/sw.js` itself is never answered either; `/sw.js` and `/sw-delayed` in the module case), so at refusal time there are always route handlers parked in `await r.fetch({ maxRedirects: 0, timeout: 0 })`.

That makes the per-case diagnoses one diagnosis. It is given once here and referenced from both sections.

## Case 1 — `capture rejects naming a registered service worker and settles every handler` (line 10552)

### (a) Failing-mechanism hypothesis

The capture's settle decision is correctly bounded, but its failure-path teardown is not, and the teardown is what this test depends on. Trace through the current harness:

1. The settle loop for each width races `interception.navigate` (the width's full capture work) against a settle timer of `DEFAULT_SETTLE_TIMEOUT_MS = 30_000` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts:116`, timer at 1083-1089). A width that never quiets rejects with "capture did not settle … within 30000ms". So the settle decision itself can cost at most ~30s per width, ~60s per route. Nothing here reaches the 300000ms test ceiling.
2. When the capture fails (or succeeds), `captureSite` tears down (`unchanged-output.ts:1222-1239`): `interception.closing = true`; `await context.close()` (1229); then `while (interception.handlers.size > 0)` waiting on `Promise.allSettled([...interception.handlers])` (1230-1234); then `await interception.navigate` (1235).
3. Every in-flight handler is parked inside `await r.fetch({ maxRedirects: 0, timeout: 0 })` (687) — `timeout: 0` is explicitly unbounded, correct on the happy path because the settle timers bound the overall capture. After close begins, the only thing that can end these handlers is the browser honouring the context-close cancellation of the in-flight `route.fetch` requests.
4. Demonstrated below: when the browser is stalled across the close (a pause of its process tree — the deterministic version of a browser stuck behind saturated CPU / cold-start load / CDP backlog), the close completes after resume but the cancellation of those `r.fetch` calls does not materialize. The handlers stay parked until the origin server drops the sockets — for the fixture's `http.createServer`, consistent with Node's default `requestTimeout` of 300s. The drain wait at 1230-1234 inherits all of it. Total capture time scaled superlinearly with the stall length: a 35s stall produced a 299.6s capture; a 60s stall produced a 299.2s capture — in both cases the run sits at the edge of the test's own 300000ms timeout.

So the flake needs only this: first-run conditions (cold Chromium start, shim compile, three parallel lane files each driving browsers, wrangler/workerd cold starts in sibling files — the first-run leg of a fresh checkout is the one moment all of this congestion exists at once) stall or congest the shared browser across the few hundred milliseconds in which the failure path performs close + drain. The refusal decision is still correct and fast; the test then wedges in teardown and dies at 300000ms — matching the `timeout=yes` rescue rows exactly. The 300s ceiling of the observed captures also explains why the failure reads as a bun test timeout rather than any assertion message.

### (b) Reproduction — forced and recorded

Forced reproduction succeeded for the mechanism; natural reproduction did not appear under load stress. All runs through `akrogon run-check` in the scratch root `/home/ivan/.akrogon/scratch-deploy-audit-t0-u1c` (rsync copy of the worktree, `node_modules` symlinked, one base commit `74276e4`, `NODE_ENV` stripped in every spawn).

Natural-load attempts (negative results):

- `check-rescue-u1c-1-…log`, `check-rescue-u1c-2-…log` — both cases in isolation: pass in 92.84ms and 79.90ms.
- `check-rescue-u1c-3-…log` — 6 parallel instances per round x 3 rounds alternating both cases: 18/18 pass, 378-594ms walls. No tail.
- `capture-rescue-u1c-4-…-out.log` — same shape under 48 busy-loop CPU burners saturating 32 cores: the run as a whole was starved past the 900s command ceiling before later rounds completed (killed at the shell level, so no `check` log exists for it), but every instance that completed (round 1, 6/6) passed in 1.2-1.5s. Evidence that pure CPU saturation slows this path ~3x but does not wedge it.
- `check-rescue-u1c-11-…log` — the full `test:cf-workers-deploy` lane (11 files, 675 cases) in scratch: green, 27.9s.
- `check-rescue-u1c-12-…log` — three full-lane instances in parallel in scratch: all green, ~38s walls.

Stall-forced demonstration (positive result) — probe `stall-probe.mjs` in the scratch root runs the exact fixture shape of this test (page registers `/sw.js` and holds `/hold` open) through `captureSite` against a real launched browser, and SIGSTOPs the browser's whole process tree once `/hold` is in flight:

- `check-rescue-u1c-7-…log` — 8s stall: captureSite returns ~130ms after SIGCONT, correct refusal message. The teardown survives a stall shorter than the settle budget.
- `check-rescue-u1c-8-…log` — 35s stall: the settle timer fires during the stall (did-not-settle), `context.close()` completes ~5s after resume, and then `captureSite` does not return until +119.1s.
- `check-rescue-u1c-9-…log` — 60s stall: `captureSite` returns at +299.2s — the test's own timeout edge.
- `check-rescue-u1c-10-…log` — same 35s stall with the scratch copy of `unchanged-output.ts` instrumented (instrumentation reverted after the run): `close start` before resume, `close done` 5s after resume, then `drain wait, handlers: 2` persisted for **264 seconds** until the held sockets died at ~300s (consistent with Node's default server `requestTimeout`). The drain loop at `unchanged-output.ts:1230-1234` is the wedge. The two parked handlers are `/hold` and `/sw.js`, both awaiting `r.fetch` cancellation that never arrived.

Why natural reproduction does not force: the loss of the close-cancellation needs the browser stalled or its CDP pipeline deeply backlogged precisely across the close+drain window (sub-second). CPU saturation alone only stretches timings ~3-4x; the pipeline keeps draining. The first-run-leg environment (fresh worktree, cold browser/shim/disk caches, three parallel lane files) is a stronger version of this congestion that cannot be rebuilt deterministically after the fact — the first-run logs are gone and the cache state is warm now. The SIGSTOP probe is the honest deterministic form of the same resource stress, and it reproduces the failure shape exactly, including the 300s-edge timing signature of the rescue rows.

### (c) Smallest concrete fix

File: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`, lines 1228-1235 (the `captureSite` teardown). The drain + close + navigate cleanup is politeness once a failure is already recorded — the capture's verdict no longer depends on it — so bound it. Minimal shape:

```ts
interception.closing = true;
const teardown = (async () => {
  await context.close();
  while (interception.handlers.size > 0) {
    for (const result of await Promise.allSettled([...interception.handlers])) {
      if (result.status === "rejected" && !(interception.closing && isContextDisposed(result.reason))) interception.fail(result.reason);
    }
  }
  await interception.navigate?.catch(() => undefined);
})();
if (interception.firstFailure !== undefined) {
  // The outcome is already decided; teardown is politeness. A browser that
  // misses the close-cancellation of in-flight route.fetch handlers would
  // otherwise hold this drain until the origin server drops the sockets
  // (Node's default requestTimeout is 300s), stretching a failed capture to
  // the test timeout. Handlers left behind reject into the disposed context
  // noiselessly (the 704/708/712 guards already treat closing errors as noise).
  await Promise.race([teardown, new Promise((resolve) => setTimeout(resolve, 10_000))]);
} else {
  await teardown;
}
```

Notes for A when applying:

- `firstFailure` is declared at line 1207 inside `captureSite` and thrown at 1246, so it is in scope at the teardown.
- Exact bound value is A's call; 10s is generous for a healthy close + drain (observed: ~130ms post-resume in the healthy-stall probe).
- Alternatively the same bound can race only the drain loop and leave `context.close()` unbounded; the drain is the demonstrated wedge, the close itself completed within ~5s of resume in every probe. The narrower variant is acceptable; the wider one costs nothing extra because the failure outcome is already fixed.
- Do not put a finite timeout on `r.fetch` at line 687: on the happy path the settle timers own the bound, and slow legitimate sites are a supported input.
- Expected effect on the flake: the refusal verdict of both tests is produced fast and correctly (it already is); teardown can no longer hold the test past ~10s, so the bun-level 300000ms timeout mode is eliminated. A stall longer than the settle budget can still produce a did-not-settle failure instead of the refusal — that is a deadline semantics question (the capture genuinely could not observe the page during the stall), separate from this wedge, and rarer by construction.

## Case 2 — `capture refuses a module worker that registers only with its options` (line 11058)

### (a) Failing-mechanism hypothesis

Identical exposure, same trace as case 1. This fixture holds `/sw.js` and `/sw-delayed` unanswered forever (`deploy-core.test.ts:11070-11085`), so at refusal time two route handlers are parked in the same unbounded `await r.fetch({ timeout: 0 })` (`unchanged-output.ts:687`); the refusal decision is made at the settle boundary from page-side recorded registrations (page-side registration recording via `readRegistrations`/`mergeRegs` at 748-775, refusal raised inside the width settle loop at 1024 and 1036) and is itself fast — observed 79.9ms idle. Everything after the decision is the same close + drain teardown at `unchanged-output.ts:1228-1235`, which inherits however long the browser takes to cancel the parked fetches, and demonstrably does not cancel them at all when the browser is stalled across the close. First-run-leg congestion (this rescue is dated 2026-12-01, two days after the capture-sw-settle rewrite landed — the first-run leg of that leaf's verification is exactly the cold-cache, parallel-lane environment) is the plausible trigger; the failure then reads as the 300000ms test timeout, matching the rescue row's `timeout=yes`.

### (b) Reproduction — forced and recorded

Same evidence base as case 1, since the fixture shape is the same mechanism (in fact simpler: this fixture never releases anything):

- Isolated and parallel-natural runs: `check-rescue-u1c-2-…log` (pass, 79.90ms), `check-rescue-u1c-3-…log` (all instances pass), lane runs `check-rescue-u1c-11/12` green. Natural reproduction not forced.
- The stall probe (`stall-probe.mjs`) reproduces this case's exact shape — one held document request plus an unanswered `/sw.js` handler parked in `r.fetch` at refusal/close time; `check-rescue-u1c-8/9/10` demonstrate the drain wedge growing the capture to the 300s edge. The probe's fixture is literally case 1's page, but case 2 differs only in which requests stay open; the wedge sits downstream of the refusal decision in shared code, so the demonstration covers both.
- Reasoning for why the natural flake cannot be forced after the fact: same as case 1 — the trigger is transient first-run browser congestion overlapping a sub-second teardown window, the cold-cache state is unrecoverable, and CPU saturation alone (shown in `capture-rescue-u1c-4-…-out.log`) only stretches the path instead of wedging it. This is the accepted documented-non-reproducible outcome of plan D10 for the natural trigger, with the mechanism itself forced deterministically.

### (c) Smallest concrete fix

The same single edit as case 1: bound the failure-path teardown in `unchanged-output.ts:1228-1235` (diff shape above). One fix covers both rescued cases because both wedge in the same shared drain. No test-side change is needed for either case; the tests' structure (tight try/finally, `.then` rejection capture rather than `expect().rejects`) already follows the harness lessons.

## Evidence index

- Verdict table: `implementation/verdicts/t0-u1c.md` (inventory 142).
- Run logs: `implementation/check-rescue-u1c-{1,2,3,4,7,8,9,10,11,12}-*.log` and `capture-rescue-u1c-*-out.log` siblings.
- Probe source: `/home/ivan/.akrogon/scratch-deploy-audit-t0-u1c/stall-probe.mjs` (scratch root; not part of the worktree, nothing committed anywhere).
- Key harness lines: `unchanged-output.ts` 116 (30s settle default), 687 (`r.fetch` timeout 0), 1222-1246 (close + drain + navigate teardown), 1083-1089 (settle timer), 1016-1036 (registration merge and refusal inside the width settle loop), 1207 (`firstFailure` declaration).
