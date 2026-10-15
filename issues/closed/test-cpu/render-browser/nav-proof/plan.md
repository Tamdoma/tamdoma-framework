# Plan: nav-proof

Debate off; synthesis is direct from brief.md + design.md. The product here is the test code itself: a change is proven by the behavior it still catches, shown as deliberate-break reds (recorded in the implementation report) and one green `bun test` per rewritten file. No criterion needs a new committed test ahead of the rewrite (each criterion's proof is a `bun test` red/green pair or a `time` measurement), so no test-before-code commits are planned.

## Read-first

- `brief.md`, `design.md` (authoritative; design wins over brief on conflict).
- `.claude/skills/_shared/libraries/page-measure.mjs` — exported focused ops: `launchIsolatedBrowser`, `closeBrowser`, `openCaseBrowser`, `closeCaseBrowser`, `captureMenuOpen`, `measureHeaderFit`, `captureScrolled`, `captureAnchor`, `evalOnPage`, `launchStats` (lines 35-817).
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — manifest shape the U5 gate hash-binds (`captureCurrent`, verify-rendered-review.ts:177-179), `STATE_FIELD`, `captureStem` conventions.
- `.claude/skills/_shared/libraries/static-http.mjs` — `serveStatic(root, transform)` → `{origin, requests, close()}`.
- `.claude/skills/_shared/libraries/browser-owner/index.mjs` — `launchTestBrowser(chromium, {headless:true})` contract.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — gate needs: `site-review.json` per site, `08-review/capture/manifest.json` present per site, menu-open P1 on affected sites, P2 coverage naming peer manifest hashes.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts:453-471` — `renderSites(networkId, siteIds|undefined, opts)`; `undefined` resolves `affectedSites` (open-cycle sites).
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — `makeRunRoot`, `linkOrSandboxClaude`, `siteRootOf`, `readJson`, `writeJson`, `sha256`, `patchLocalQaAuthors`.
- `.claude/skills/dev-render-satellite/renderers/1.7.0/render.js` — frozen bundle; deliberate-break patch surface (site-menu markup ~17522, sticky CSS ~11937, scroll-margin ~11943, details-content/menu CSS ~11946-11958).
- `learnings/LESSONS.md` — relevant: playwright-test-shim (test API needs the package's `./test` entry), bun-test-path-needs-dot-slash, leaf-artifacts-authoritative-checkout (artifacts go to the registered checkout's issues/ tree, not the worktree), criterion-names-red-baseline-check.

## Decisions

D1. Stage 6 of `site-nav-e2e-run.ts` stops calling `captureSite`. One `launchIsolatedBrowser` still serves the run; per site: `openCaseBrowser`, `serveStatic(dist)`, five focused ops — `captureMenuOpen(home,390,844)`, `measureHeaderFit(home,1024)+evalOnPage(overflow expr)`, `measureHeaderFit(home,1440)+overflow eval`, `captureScrolled(longest,1440)`, `captureAnchor(longest#h2id,1440)` — `closeCaseBrowser`, `server.close()`. No PNGs, no default page set, no focus/contrast/fonts/motion/JS-off capture ops. Estimated ops per site ~65 vs ~700 today (the 10-site stage-6 was ~7,000 blepsis boots per consultant E).

D2. The runner still writes per-site `08-review/capture/manifest.json` — `{_schema_version, site_id, build_record_hash, dist_tree_hash, pages:[{url_path,page_kind,captures:[{width,height,state,measured_json}]}]}` with no `png`/`png_sha256` fields (the gate only hash-binds the manifest bytes) — plus one `measured_json` file per state under `08-review/capture/`. Review P1 evidence `capture_path` names the measured_json file; P2 `capture_path` names the first measured_json. `writeSiteReview` unchanged.

D3. Longest-page + anchor-id helpers (markdown-byte walk + `firstHeadingId` regex) are duplicated as small local functions in the runner; `satellite-site-capture.ts` is product and is not imported for this.

D4. Rerender stability becomes a bounded real rerender, not a full-network one: `site-nav` rerenders `["site-1"]` explicitly, asserts `summary.sites==["site-1"]` (rerender.targets), `distHash(site-1)` identical (rerender.hash:site-1), and `distHash(site-7)` plus its ledger phase-log slice unchanged (peer.readonly). The `stale.chrome_plan`/`stale.clean` probe keeps its site-2 mobile_menu flip and restores. `renderSites(undefined)` no longer runs here.

D5. `chrome-copy-e2e-run.ts` keeps its full verify/repair/negative surface; only the determinism block is bounded: rerender `["site-1"]` explicitly, assert target list, site-1 dist-hash identity, and site-5 (peer) dist + ledger slice unchanged. One `renderSites` call per run plus one single-site rerender.

D6. `contact-page-e2e.test.ts` keeps pool-init negatives and plan determinism unchanged; drops the second all-AFFECTED `renderSites` rerun and replaces it with `renderSites(NETWORK_ID, ["site-1"], opts)` asserting `distHash` equality and site-5 dist unchanged. Planner reruns (byte-identical trees) stay in-process.

D7. Playwright stage 7 stays as-is (criterion 1 names the JS and no-JS interactions; `launchTestBrowser` through the wrapped chromium launch counter, one launch, ten parallel contexts). Tracing stays gated on `TAMDOMA_DIAGNOSTIC_RERUN=1`.

D8. Check IDs keep their names where coverage survives (`cap.menu_open:<site>` etc.); dropped per-capture checks (`cap.overflow_x` folds into the header-1440 measured_json and a `cap.overflow_x:<site>` check reads it there) are renamed only where the shape changed. `site-nav-e2e.test.ts` / `chrome-copy-e2e.test.ts` keep asserting the new check-id set — update the expected-id tables to match (rerender.hash:site-1 only; nav.about_last / nav.label unchanged; add the peer.readonly + rerender.targets rows unchanged).

D9. Criterion-4 accounting: site-nav renders each of its 10 sites exactly once plus one site-1 rerender; chrome-copy 5 + one site-1 rerender; contact-page 4 + one site-1 rerender. Static proof: `grep -n 'renderSites('` over the three files shows exactly the calls listed here.

D10. Break matrix (each runs the affected `bun test` through `akrogon run-check`, must go red on the named check, then revert with `git restore`):
- menu_open@390 — patch render.js menu markup `<details class="site-menu"` (e.g. drop the `site-menu` class) → `cap.menu_open:<site>` red.
- header_1440 — patch nav CSS to force a second row (e.g. `.site-header .site-menu nav ul { display: block }` at 11956) → `cap.header_1440` red.
- header_1024 — patch `.site-menu > summary { display: none }` (11953) to always show → `cap.header_1024` red (rows !== 0).
- scrolled/pinned — patch `position: sticky` (11937) → `cap.scrolled` red on pinned sites.
- anchor — patch `scroll-margin-top` (11943) to 0 → `cap.anchor` red (`covered_by_pinned`).
- overflow — patch nav container to fixed width > viewport → `cap.overflow_x` red.
- JS interaction — delete the Escape handler script in render.js:17522 → `ix.escape` red.
- no-JS — patch `<details` to a non-details element or strip summary → `ix.jsoff` red.
- target selection — patch `renderSites` targets line (~461) to ignore `siteIds` → `rerender.targets` red.
- peer rewrite — patch `renderSiteRecorded` (or render-sites loop) to always write a marker file into every site dist → `peer.readonly` red.
- rerender nondeterminism — patch render.js to emit `Date.now()` in HTML → `rerender.hash:site-1` red.
Each break is one sed-style patch, run-check red, `git restore`, recorded in the report (break, failing check id, command).

D11. Criterion-5 measurement: `akrogon run-check --name nav-proof-cpu -- bash -c 'time bun test <three files>'` (`uptime` 1-min load recorded in the report), user+sys summed ≤ 200 CPU-s. One invocation covering all three files.

D12. env: no credentials; `blepsis` on PATH, Playwright managed Chromium already in `~/.cache/ms-playwright`. `bun install --frozen-lockfile --backend=copyfile` runs in the worktree before any `bun test` (leaf-worktree lesson 2026-10-05). No `Missing:` names from `akrogon status`.

## Interfaces the rewrite consumes

- `pageMeasure.launchIsolatedBrowser() → {runtimeDir, port, child}`; `openCaseBrowser(browser) → {…, browserContextId}`; `captureMenuOpen(cb, url, w, h, null)` → `{open,controls,last_link_visible}`; `measureHeaderFit(cb,url,w,h,null)` → `{rows,overflow_px}`; `captureScrolled(cb,url,w,h,null)` → `{scroll_y,pinned_visible}`; `captureAnchor(cb,url,anchorId,w,h,null)` → `{target_visible,covered_by_pinned}`; `evalOnPage(cb,target,'JSON.stringify(document.documentElement.scrollWidth - document.documentElement.clientWidth)')`; `closeCaseBrowser`; `closeBrowser`; `launchStats.launches`.
- `serveStatic(dist, null) → {origin, requests, close()}`.
- `launchTestBrowser(chromiumWrapper, {headless:true})`, `pw.newContext({viewport, javaScriptEnabled?})`.
- `render.renderSites(networkId, siteIds|undefined, {audit_evidence_dir, frozen_time_iso}) → {sites, comparisonStatus}`.
- `treeHash`, `buildRecord.parseBuildRecord`/`staleBuildInputs`, `records.writeSiteReview`, `gate.verifyRenderedReview(NETWORK_ID, handoffPath)`.
- fixture-ctx: `makeRunRoot`, `linkOrSandboxClaude`, `siteRootOf`, `readJson`, `writeJson`, `sha256`, `patchLocalQaAuthors`.

## Waves

W1 — three parallel units, disjoint owned paths:
- U1 `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts` + `site-nav-e2e.test.ts`: rewrite stage 6 per D1-D3, bounded rerender per D4, expected-id table per D8. Runs `bun test` green + all break runs from D10 it covers. Shared test resource: blepsis-managed Chromium (independent of the other units' runs; runs serially within the unit).
- U2 `chrome-copy-e2e-run.ts` + `chrome-copy-e2e.test.ts`: bounded rerender per D5 + expected-id table. Own break runs: target-selection, peer-rewrite (shared mechanism, but D10 runs them against chrome-copy once and site-nav once — both files are patched on the leaf tree, so only U1/U2's own file's red is required; to keep it simple each unit runs the three criterion-3 breaks against its own rewritten file once).
- U3 `contact-page-e2e.test.ts` + `contact-page-e2e.fixtures.ts`: per D6, plus the break for `Date.now()` rerender nondeterminism (its rerender.hash site-1 check). No browser.

No shared test resource forces serialization across W1 units: U1 is the only blepsis/Playwright consumer; U2/U3 spawn only bun subprocesses. All three may overlap.

W2 — one unit (integrator, owns `plan.md`-listed report artifacts only, no product paths): criterion-5 `time` run, criterion-4 grep accounting, assembles the criterion→evidence table for the implementation report. Depends on all of W1 (needs the final rewritten files on disk).

Every wave ≤ 3 units; not serial-solo.

## Criterion → proof map

| Criterion | Proof command (via `akrogon run-check`) | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (9 properties) | `bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` after each D10 patch; green after revert | each named nav property regression | minutes each ×9 | any change to site-nav-e2e-run.ts, render.js nav/header/menu emit |
| 2 (variant values measured) | same green run — checks `cap.*` for all 10 sites covering header_nav {brand-left,brand-center,nav-minimal}, header_behaviour {static,pinned,pinned-bar}, mobile_menu {drawer,overlay,sheet} | a variant never exercised in a real browser | minutes | variant-map or expected-mix edit |
| 3a target selection | break run (D10) → `rerender.targets` red | rendering outside the requested set | minutes | render-sites.ts changes |
| 3b peer bytes | break run (D10) → `peer.readonly` red | touching the unrequested peer | minutes | same |
| 3c rerender bytes | break run (D10) → `rerender.hash:site-1` red | nondeterministic rerender | minutes | same |
| 4 (render counts) | `grep -n 'renderSites('` on the three files vs D9 accounting | an accidental extra full-network render | seconds | any edit to the three files |
| 5 (≤200 CPU-s) | `akrogon run-check --name nav-proof-cpu -- bash -c 'time bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts'` with the 1-minute load recorded | CPU regression | minutes | any edit to the three files or their helpers |

Restart boundaries: each `bun test` file is one restartable unit; the W1 break runs are independent single-run loops.

## Doc checklist

No agent or human doc is affected: SKILL.md/prose claim no per-test facts; the three test files are self-describing. One line to state that in the report.
