# Review A: nav-proof

Base reviewed: `3008d9008bf73b20cba2d208b96dd3b945db2534`. Head reviewed: `f8eb704dfcc899371675a1056c933068ca0c9b4d`. Diff: 5 test files, +186/−71, no product files touched.

## What I checked

- **Diff vs plan**: D1–D9 implemented as written. Stage 6 uses only the focused exports (`captureMenuOpen`, `measureHeaderFit` ×2 with folded `overflow_x_px` eval, `captureScrolled`, `captureAnchor`) on one `launchIsolatedBrowser` + one `openCaseBrowser` per site; lean manifest written with no png fields; `measured` map feeds the cap checks; `writeReview` evidence points at measured_json files that actually exist on disk.
- **Criterion 1**: every named property still asserted (`cap.menu_open`, `cap.header_1440`, `cap.header_1024`, `cap.scrolled`, `cap.anchor`, `cap.overflow_x`, `ix.menu_open1024/tab_walk/escape/jsoff`); report records 9 property breaks, all red and reverted. The `anchor_covered`-field guard was dropped from `cap.scrolled` — it was a shape assertion, not a navigation property; the pinned-visibility assertion stands.
- **Criterion 2**: `cap.*` checks cover all 10 sites; `HEADER_VARIANT_MAP`/`EXPECTED_MIX` unchanged, so all three header_nav modules, all three behaviours, all three menus are still exercised in a real browser.
- **Criterion 3**: `rerender.targets`, `peer.readonly`, `rerender.hash:site-1` all asserted and each proven red by its own break in the report (targets patch, site-7 marker patch, Date.now patch).
- **Criterion 4**: `grep -n 'renderSites('` shows one full-network call + one `["site-1"]` call per file — matches plan D9 accounting.
- **Criterion 5**: `time` run recorded: real 28.8 s, user+sys 70.6 CPU-s ≤ 200. Host load was 9–24 (other leaf lanes); user+sys is load-independent and the margin is 65 %, so the bound holds. Noted as a caveat, not a gap.
- **Gate contract**: `verifyRenderedReview` reads the manifest only for `hashFile` equality and `requireMenuOpenEvidence` reads P1 states; the dropped `png`/`png_sha256` fields are never read by a consumer (`png_sha256` is only read for favicon records in audit-core, unrelated). Evidence `capture_path` values are non-empty strings naming written files.
- **check ids**: `browser.capture_contexts` now counts a local `captureContexts` counter incremented once per `openCaseBrowser` — atomic per site, asserts 10.
- **contact-page**: bounded rerender asserts `second.sites == ['site-1']`, site-1 hash identity, and site-5 untouched via `treeBytes` (dist-absent path taken since site-5 never renders).
- **Rerun evidence freshness**: all green runs were taken on head `f8eb704df` after the last change; worker runs preceded cherry-pick but the identical content was re-run on the lane (41.6 s green).
- **Trailers**: all five changed test files carry `Test-Change:` trailers on their commits.
- **Docs**: no doc names these tests; no AREA.md affected.

## Findings

**Nit 1** — the report's `menu-open` break is the class-rename variant (blepsis click can't find the selector, run aborts) plus a second `onclick=preventDefault` variant (red at `cap.menu_open`). Two breaks for one property is more than the plan's minimum; harmless. Deferred: no criterion requires the abort-path break to also name the failing check id.

**Nit 2** — `ix.jsoff`'s break proves the property via a Playwright click timeout on the noscript-hidden menu rather than a clean `openAttr === null` check failure; the regression is caught either way. A cleaner renderer-side break doesn't exist because JS-on and JS-off share the same native `<details>` toggle — a markup break that kills the toggle always fails `cap.menu_open` first. Deferred: the brief's property is "no-JS interaction fails on break", which holds.

No Fix findings. The leaf's checks lane (`akrogon verify` → cheap) ran green on the reviewed head.

## Verdict

ready
