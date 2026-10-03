# Review A — capture-asset-bytes (initial)

Base: `a3d08d1e34d12959cb76b29cdda47a388fb4ca2f` (AKROGON_BASE)
Reviewed head: `fcdfea3f2` (4 commits: fixtures `2e3888955`, rewrite `4b584ec3d`, tests `f49c0e076`, per-route context `fcdfea3f2`)
Scope: `git diff AKROGON_BASE...HEAD` — `unchanged-output.ts` (+200/-37), `deploy-core.test.ts` (+314), fixtures 30/31 (10 files).

## Verified

- Criterion 1: fail-first observed on baseline (31 wrongly `pass:true` at deploy-core.test.ts:6772 pre-rewrite); post-rewrite `30`/`31` both green.
- Criteria 2-7: six `capture <behavior>` tests green on head; errors name URL (`asset fetch failed for <url>: fetch: aborted`) and worker (`service worker registered during capture: <url>/sw.js`).
- Criterion 8: full file 247/247 on `fcdfea3f2` (`full-deploy-core-4.log`). Two earlier one-case flakes (`15`, `04`) were reproduced with diff dumps — deferred post-`networkidle` image request bleeding into the next route's capture — and repaired by per-route contexts; mechanism verified impossible post-fix (cross-context requests cannot exist).
- Criterion 9: `hooks:parity` 17/17, `contracts:verify` ok, `hooks:selftest` 2059/2059.
- Design: redirect statuses replayed without digest, 300 digested, disposal cancellations filtered, first failure wins, no exports changed, owned paths only. Operator amendment (redirect-hop bytes undigestable) is a recorded known limit, satisfied as written.
- Docs: header comment updated to name the intercepted fetch; grep across `dev-cf-workers-deploy` docs shows no other stale byte-source claim. No AREA.md touched by the diff.

## Findings

### Fix F1 — disposal filter misses sibling teardown messages; benign close-race can fail a clean capture

- Source (realistic): a real site whose asset response resolves in the teardown window — the same deferred/straggler request class the per-route-context fix deliberately cancels. `route.fetch` may resolve (headers+body received) while `fetched.body()` or `route.fulfill` is still in flight when `captureSite` runs `context.close()`.
- Defect: `isContextDisposed` matches only `"Request context disposed"`. Installed 1.63.0 produces at least two other messages for the identical cause: `fetched.body()` after `fetchResponses` is cleared throws plain `Error("Response has been disposed")` (coreBundle.js:59461-59462), and channel calls after close reject `TargetClosedError("Target page, context or browser has been closed")` (coreBundle.js:12242, 57725; `fetchResponseBody` reaches a disposed dispatcher). A handler rejection carrying either is fed to `interception.fail` (unchanged-output.ts `handle` catch and drain loop).
- Consequence today: `captureSite` throws `asset fetch failed for <url>: Response has been disposed` on an otherwise clean capture — a false UNCHANGED_OUTPUT failure on a real deploy, nondeterministic.
- Criterion/gap: design "Cleanup on every exit" — "A rejection caused by that disposal ... is not an error"; brief criteria 2/7 settle semantics; criterion 8 stability.
- Suggested repair: extend the filter to the disposal family (`"Request context disposed"`, `"Response has been disposed"`, `"Target page, context or browser has been closed"`) — all three are the capture's own teardown, matching the design's rule, not a catch-all.

### Fix F2 — `Promise.race([navigate(), interception.failed])` leaves the loser unobserved

- Source (realistic): any failing capture (criteria 2, 5 paths, or a real dead asset on a live site) — `failed` wins while `navigate()`'s `page.goto` is still in flight.
- Defect: `Promise.race` does not cancel the loser. After `captureRoute` throws, `context.close()` rejects the still-pending `goto` (`Target page, context or browser has been closed`), and `navigate()`'s rejection has no attached handler — an unhandled rejection in the host process (bun:test prints "Unhandled error between tests"; a deploy caller under `--unhandled-rejections=throw` crashes). Symmetrically, a *genuine* late navigation error after the race is silently dropped instead of reaching `fail`.
- Consequence today: noisy process-level unhandled rejection on every early-failure path; in a hooked deploy run it can abort the parent or pollute gate output. The C2/C5 settle tests passed because the goto rejection lands before the listener window or inside it nondeterministically — they do not pin this.
- Criterion/gap: design "Failures: ... does not surface as an unhandled callback error" and "Every other rejection is [an error]" folded into the reported failure.
- Suggested repair: attach an observer to the navigation promise before racing, e.g. `const navigating = navigate(); navigating.catch((err) => { if (!isContextDisposed-family(err)) interception.fail(err); });` then race as today — the loser folds into `fail` instead of going unhandled.

### Operator actions

None.

## Verdict (initial)

`fix` — F1 and F2 are reachable concurrency defects in the teardown path this leaf exists to harden.

## Re-check after B's check.repair — 2026-10-02

Prior reviewed head: `fcdfea3f2`. Repaired head: `8a47d96f8` on old base; rebased onto `origin/main` `7be93fcc0` → `744cf9ad872cd3076ffe4a6760c78ddaa605b8fe` (same code, range-diff equal).

Repair diff inspected: `fcdfea3f2..744cf9ad8` on `unchanged-output.ts` (+22/-3) and `deploy-core.test.ts` (new disposal test + C7 rewrite).

### A-F1 — repaired correctly

`CONTEXT_DISPOSAL_ERRORS` covers the three specific messages (`unchanged-output.ts:506-510`), and a per-route `interception.closing` flag — set in the route `finally` before `context.close()` (`unchanged-output.ts:723`) — restricts suppression to the capture's own teardown. Pre-teardown errors still `fail`; the flag covers failure exits too since `finally` runs on throw. New test `capture cancels a fetched response disposed during its own context close` reproduces the deterministic lifecycle ordering via an instrumented `context.close`; verified red→green by B. No defect introduced.

### A-F2 — closed, my finding was wrong

`Promise.race` attaches handlers to every input, so a post-settle loser rejection stays observed — B's native Bun proof shows 0 unhandled rejections, matching coreBundle.js race semantics. No defect; closed.

### B-F1 — repaired correctly

`goto` now uses `waitUntil:"commit"` and `nav.text()` is read on the first width before `waitForLoadState("networkidle")` (`unchanged-output.ts:624-626`), retaining the original document before the in-page navigation can discard the body. C7 now runs the hung-image plus navigation on both viewports and asserts `htmlNormalized` contains `<h1>original</h1>` and excludes `<h1>second</h1>`. Other rejections still propagate — no swallowed error.

### Merge-check repair (A's check.fix)

B's merge run hit `framework:verify` red on `skills:typecheck` — `markdown-it` unresolved, environment only. `bun install --frozen-lockfile` in the worktree + full rerun: green end-to-end (`$TMPDIR/framework-verify-rerun.log`, `skills:typecheck` Done in 1.71s, zero fails).

## Verdict (re-check)

`ready` — both Fixes resolved, no repair-introduced defect, all criteria proven on `744cf9ad8` (248/248 deploy-core, parity 17/17, contracts ok, selftest 2059/2059, framework:verify green).
