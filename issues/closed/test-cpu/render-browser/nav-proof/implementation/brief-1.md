# Sub-brief 1: nav-proof U1 — site-nav focused capture + bounded rerender

Worktree: `/home/ivan/.akrogon/worktrees/framework/nav-proof-u1` (detached at the leaf HEAD `3008d9008`).

## 1. Goal

Rewrite `site-nav-e2e-run.ts` stage 6 (real U4 capture) so it measures only the five navigation facts through the existing focused `page-measure.mjs` ops instead of the full `captureSite` default capture, and bound the stage-5 rerender to one site. Implements leaf plan D1–D4, D7, D8 (`/home/ivan/Work/infra/tamdoma/framework/issues/open/test-cpu/render-browser/nav-proof/plan.md`).

## 2. Acceptance criteria

1. `bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` is green in your worktree.
2. The runner no longer imports `satellite-site-capture.ts` (`captureSite`) and performs no default page-set captures, no PNG writes, no focus-order/contrast/fonts/motion/JS-off/reduced-motion measurement ops.
3. Per site it still measures: menu open at 390×844 on home; header fit at 1440 and 1024 on home; `overflow_x_px` on home at 1440; scrolled/pinned at 1440 on the longest page; anchor arrival at 1440 on the longest page's first `h2[id]`; each on a real browser through the focused exports.
4. One `launchIsolatedBrowser` for the whole run, one `openCaseBrowser` context per site (assert both counts), sites may run in parallel on the shared browser.
5. Stage 5 rerender is `renderSites(NETWORK_ID, ["site-1"], opts)` asserting `summary.sites` is exactly `site-1` (check id `rerender.targets`), `distHash(site-1)` unchanged (`rerender.hash:site-1`), and site-7's dist hash plus its ledger phase-log slice unchanged (`peer.readonly`). No `renderSites(NETWORK_ID, undefined)` call remains.
6. Stage 8 still writes reviews the real `verifyRenderedReview` gate passes: per-site `08-review/capture/manifest.json` present (see §4), one P1 entry per measured state including `menu-open` at width 390 on every site, P2 entries unchanged in shape (`compared_with` peer `capture_manifest_hash` = sha256 of that peer's manifest file bytes).
7. `site-nav-e2e.test.ts` expected-id table matches the new check-id set: `cap.menu_open`, `cap.header_1440`, `cap.header_1024`, `cap.scrolled`, `cap.anchor`, `cap.overflow_x`, `ix.*` unchanged per site; `rerender.hash:site-1` only; `rerender.targets`, `peer.readonly`, `stale.*`, `nav.label`/`nav.about_last`, `plan.*`, `neg.*`, `browser.*` checks still present (context count asserted in-runner, see §4).
8. Playwright stage 7 unchanged (one `launchTestBrowser`, per-site contexts, `TAMDOMA_DIAGNOSTIC_RERUN` trace gate).

## 3. Read-first

- `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts` (current file, 831 lines — stages 1–4, 7, 8 stay unless listed here)
- `.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts`
- `.claude/skills/_shared/libraries/page-measure.mjs` — exports at lines 35-817
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — copy the manifest/stem conventions, do not import it
- `.claude/skills/_shared/libraries/static-http.mjs` — `serveStatic`
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — `captureCurrent` (manifest hash), `requireMenuOpenEvidence`, P2 coverage
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — P1 `state` must be one of default|menu-open|scrolled|anchor|header; `width` one of 360|390|1024|1440; evidence `capture_path` a non-empty string
- This skill's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Rewrite stage 6 in `site-nav-e2e-run.ts`:

- Keep `const pageMeasure = await import(.../page-measure.mjs)`. Drop the `capture` import.
- Track contexts locally: `let captureContexts = 0;` incremented once per `openCaseBrowser`; replace `browser.capture_contexts` check with `captureContexts === ALL_SITES.length`.
- Per site (inside the existing `Promise.all(ALL_SITES.map(...))` shape):
  - `const cb = await pageMeasure.openCaseBrowser(captureBrowser); captureContexts += 1;` (mutating a shared counter inside the map callback is fine — increments happen synchronously before awaits resume; if unsure, collect ids returned).
  - `const server = await staticHttp.serveStatic(dist, null)` where `dist = join(siteRoot(siteId), "07-build", "dist")` — import `static-http.mjs` once at stage top.
  - `homeUrl = server.origin + "/"`.
  - `menuOpen = await pageMeasure.captureMenuOpen(cb, homeUrl, 390, 844, null)` → check `open === true && controls > 0 && last_link_visible === true` (`cap.menu_open:<site>`).
  - `fit1440 = await pageMeasure.measureHeaderFit(cb, homeUrl, 1440, 800, null)` then a second eval on a fresh tab for overflow: use `const t = await pageMeasure.openPage(cb, homeUrl); await pageMeasure.setViewport(cb, t, 1440); const overflow = await pageMeasure.evalOnPage(cb, t, 'JSON.stringify(document.documentElement.scrollWidth - document.documentElement.clientWidth)'); await pageMeasure.closePage(cb, t);` — check `cap.header_1440` (rows===1 && overflow_px===0) and `cap.overflow_x` (overflow === 0).
  - `fit1024 = await pageMeasure.measureHeaderFit(cb, homeUrl, 1024, 800, null)` → `cap.header_1024` rows===0.
  - Longest page: `await readdir(join(siteRoot(siteId), "04-content", "pages"))` markdown files, pick max `Buffer.byteLength` of post-frontmatter body (same rule as captureSite: split on `---\n...\n---`); map file's `url_path` frontmatter or, simpler, pick the longest `.md` and read its `url_path:` frontmatter line.
  - `scrolled = await pageMeasure.captureScrolled(cb, server.origin + longestPath, 1440, 800, null)` → `cap.scrolled` `pinned_visible === (planEntry.header_behaviour !== "static")` (drop the old `anchor_covered` field check).
  - Anchor id: first `<h2[^>]*\sid="([^"]+)"` in `join(dist, pageDistFile(longestPath))` where `/`→`index.html`, `/x`→`x/index.html`. If none, skip anchor capture+check for that site (record the manifest without the state).
  - `anchor = await pageMeasure.captureAnchor(cb, server.origin + longestPath, anchorId, 1440, 800, null)` → `cap.anchor` `target_visible===true && covered_by_pinned===false`.
  - Write `08-review/capture/<slug>-<width>-<state>.json` files: `home-390-menu-open.json` = `{url_path, width:390, height:844, state:"menu-open", menu_open: menuOpen, failed_requests: serverFailedDelta}` etc., mirroring the product's STATE_FIELD keys (`menu_open`, `header_fit`, `scrolled`, `anchor`). Fold `overflow_x_px` into the home-1440 `header` measured_json.
  - `server.close()` + `closeCaseBrowser(cb)` in `finally`.
- Build `manifests[siteId]` as `{_schema_version:"1.0.0", site_id, build_record_hash: sha256 of build-record.json file bytes, dist_tree_hash: await treeHash(dist,[]), pages:[{url_path, page_kind, captures:[{width,height,state,measured_json}]}]}` — no `png`/`png_sha256` fields. Write it to `join(siteRoot, "08-review", "capture", "manifest.json")` (mkdir -p first; plain `writeFileSync` of `JSON.stringify(manifest,null,2)+"\n"` is fine — the gate only hash-binds the file). Keep `manifestPaths[siteId]`/manifestHash for stage 8.
- `readMeasured` helper: repoint to read the written measured_json files from the local capture map; simplest is to keep the measured values in a `Map` instead of re-reading — restructure the per-site check block to consume the returned values directly.
- Keep the checks `browser.capture_launches` (`launchStats.launches === 1`) and `browser.capture_contexts` (local counter).

Stage 5 edits: replace the `renderSites(NETWORK_ID, undefined, renderOpts)` block with `renderSites(NETWORK_ID, ["site-1"], renderOpts)`; assertions per criterion 5 above. Keep the `stale.chrome_plan`/`stale.clean` probe (site-2 mobile_menu flip) as is — order it before or after the rerender block, whichever keeps the tree consistent.

Stage 8 (`writeReview`): build `p1` entries from the captured states `{url_path, width, state, result:"pass", evidence:[{capture_path:"08-review/capture/<file>.json", selector:null, note:"fixture capture"}]}` — `capture_path` now names the measured_json. `p2` evidence `capture_path` may name the site's first measured_json. `capture_manifest_hash` stays sha256 of the manifest file. `dropMenuOpen` variant still needed for the `neg.menu_evidence` negative.

`site-nav-e2e.test.ts`: update the expected-id lists to the new set (criterion 7). Timeout stays.

## 5. Do-not

- Do not edit `page-measure.mjs`, `satellite-site-capture.ts`, `static-http.mjs`, `browser-owner`, `render-sites.ts`, `render.js`, or any product file — test files only; return a mismatch if an export is missing instead.
- Do not write or edit tests beyond the two owned files; you may update `site-nav-e2e.test.ts`'s expected-id table because that is this unit's own file.
- Do not delete the named negatives (`neg.menu_evidence`, `neg.chrome_mix`) or the `plan.*`/`nav.label`/`nav.about_last` static asserts.
- Do not add PNG screenshots, focus-order, contrast, fonts, motion, reduced-motion or JS-off measurement calls anywhere in the runner.
- Do not run `akrogon verify` or other test files; do not stop processes by name pattern; use `akrogon stop-run <id>` if a run must stop.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Edit stage 6 per §4 (captures + manifest + per-site checks).
3. Edit stage 5 per §4 (bounded rerender) and stage 8 `writeReview` P1/P2 evidence fields.
4. Update `site-nav-e2e.test.ts` expected ids.
5. Run the test green (§7). Iterate until it passes; keep `result.json` runRoot path for the report.
6. Commit the two files with the `Test-Change` trailer (§8).

Advisory size: 2 files, under ~60 turns. A full green run takes ~5–13 minutes wall; run it as a background command, not a blocking `bun test` under a short timeout.

## 7. Commands

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- Targeted test: `bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` (run from the worktree root; use a background run + poll because wall time exceeds 2 minutes)

## 8. Done-when, evidence and report

Done when: criteria 1–8 hold and the commit exists on the detached HEAD. Report back: commit id, the test command and its pass output tail (including `checks N all_pass=true` and the RUNROOT line), changed files and reasons, any check ids removed or renamed.

Commit message must end with the trailer block:

```
Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts nav-proof rewrite: focused five-fact capture + bounded rerender (brief criteria 1-4)
Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts nav-proof rewrite: expected check-id table updated for focused capture
```

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
