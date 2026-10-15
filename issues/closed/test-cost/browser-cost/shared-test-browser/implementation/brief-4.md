# Brief 4 — W2-U3: site-nav capture stage shares one browser

Worktree: `/home/ivan/.akrogon/worktrees/framework/shared-test-browser-u4` (detached at leaf HEAD). Run `bun install --frozen-lockfile --backend=copyfile` there first.

## 1. Goal

Plan decision D6 of leaf `shared-test-browser`: site-nav-e2e stage 6 (page-measure capture over 10 sites) uses ONE `launchIsolatedBrowser` with a `Target.createBrowserContext` case per site, and the runner reports launch counters the outer test now requires.

## 2. Acceptance criteria

- `satellite-site-capture.ts` `captureSite(siteRoot, browser)`: when `browser` is a real `IsolatedBrowser`, `captureSitePages` opens ONE `openCaseBrowser(browser)` per site and `closeCaseBrowser` in a `finally` around the live-capture section (all tab ops for that site's jobs run on the case handle). `browser === null` stub path unchanged. Export `const captureStats = { contexts: 0 }` (mutable) and increment per `openCaseBrowser` call.
- `site-nav-e2e-run.ts` stage 6: one `launchIsolatedBrowser()` before the `Promise.all`, passed to all 10 `captureSite` calls, one `closeBrowser` after. Update the comment that today says "One isolated browser per site".
- New `check()` rows in the runner: after stage 6 — `check("browser.capture_launches", pageMeasure.launchStats.launches === 1, ...)` and `check("browser.capture_contexts", capture.captureStats.contexts === 10, ...)`; after stage 7's Playwright launch — `check("browser.pw_launches", pwLaunches === 1, ...)` where `pwLaunches` counts only successful launches (increment after each `chromium.launch` returns; the existing channel-fallback keeps working — a failed first attempt doesn't count).
- Outer test `.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` requires ids `browser.capture_launches`, `browser.pw_launches`, `browser.capture_contexts` (already committed) — they must appear AND pass.
- `satellite-site-capture.test.ts` and the full render-satellite suite stay green.

## 3. Read-first list

- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `captureSitePages` (:325), live-capture section starts after the `browser === null` stub return (~:404), `captureSite` (:494). Type `IsolatedBrowser` imported from page-measure already.
- `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts` — stage 6 (:550-563, per-site launch today), stage 7 Playwright launch (:632-640, channel fallback), `check(id, ok, detail)` helper.
- `.claude/skills/_shared/libraries/page-measure.mjs` — exports `openCaseBrowser`, `closeCaseBrowser`, `launchStats` (all tab ops accept a case handle `{...browser, browserContextId}`).
- `.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` :60-75 — required check ids.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `satellite-site-capture.ts`, `site-nav-e2e-run.ts` only.

- `satellite-site-capture.ts`: import `openCaseBrowser`, `closeCaseBrowser` from page-measure (add to the existing import). In `captureSitePages`, after the `browser === null` stub branch: `const caseBrowser = await openCaseBrowser(browser); captureStats.contexts += 1;` then run the existing live section with `caseBrowser` in place of `browser`, `finally { await closeCaseBrowser(caseBrowser); }`. All page ops inside take the case handle — they accept either shape already.
- `site-nav-e2e-run.ts`: hoist `const captureBrowser = await pageMeasure.launchIsolatedBrowser();` before `Promise.all`; `try { await Promise.all(ALL_SITES.map(async (siteId) => { manifestPaths[siteId] = await capture.captureSite(siteRoot(siteId), captureBrowser); })) } finally { await pageMeasure.closeBrowser(captureBrowser); }` (drop the per-site launch/close inside the map). Add the two stage-6 checks after the loop. For stage 7: `let pwLaunches = 0;` wrap both launch attempts: on success `pwLaunches += 1` before use; `check("browser.pw_launches", pwLaunches === 1, "launches=" + pwLaunches)` after the launch block (or right after `pw` is bound, inside the try that follows — pick the spot where `check` is already in scope; it is file-scope).
- `launchStats` is `{ launches: number }`, mutable export on the page-measure module (same module instance the runner imports — it already does `await import(...)` once).

## 5. Do-not, reasons and exceptions

- Do not edit test files; a red planned test with correct product code is a mismatch return.
- Do not change stub-path behavior, manifest shape, capture job ordering, or stage 7's context-per-site Playwright logic.
- Do not touch page-measure.mjs (W1 owns it, landed).
- Do not stop processes by pattern.
- Reasons restated: isolation moved from process-per-site to context-per-site; everything downstream (manifests, interaction stage) consumes the same artifacts.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Edit `satellite-site-capture.ts` (case browser + counter), then `site-nav-e2e-run.ts` (shared browser + three checks).
3. `bun test --timeout=30000 ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` → green.
4. `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` — the full e2e (~3-8 min: it runs the real runner over 10 built sites; the committed run took ~2.6 min for stage 6+7) → green including the three browser.* ids.
5. `bunx biome lint` both files → 0 errors; `bun run skills:typecheck` → clean.
6. One commit, e.g. `feat(site-nav): one capture browser for all ten sites, launch counters`.

Advisory size: 2 files, under ~25 turns.

## 7. Commands

- `bun test --timeout=30000 ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts`
- `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts`
- `bunx biome lint .claude/skills/_shared/libraries/satellite-site-capture.ts .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts`
- `bun run skills:typecheck`

## 8. Done-when, evidence and report

Green outputs pasted, lint/typecheck clean, commit id, plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
