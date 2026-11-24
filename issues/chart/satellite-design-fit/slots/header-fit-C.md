# Header Fit at Design Save — Slot C Notes (#863)

Date: 2026-11-23. Target HEAD: `/home/ivan/Work/infra/tamdoma/framework`.

---

## Code Verification: Prepare Preview vs. Built Page at 360px

Verified in `.claude/skills/_shared/libraries/pinned-renderer-check.ts` (`pinnedRendererViolations`) and `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` (`renderSitePackage`, prepare branch vs. dist branch):

- **Identical header bytes:**
  1. **Renderer version:** `pinnedRendererViolations` resolves the exact same frozen renderer as the build (`00-network/renderer-upgrade.json` -> `07-build/build-record.json` -> `RENDERER_VERSION`) via `resolveRendererVersion` and executes that frozen bundle's `runFrozenPrepare`.
  2. **Chrome & nav HTML:** Both branches call `renderPackagePage` with identical `chromeParts(chromeSource, siteId)`, `packageMenuHtml(nav, loaded.chrome.menu_label)`, `packageNavLinksHtml(nav)`, `businessName`, `<a class="skip-link ...">`, and `<meta name="viewport" content="width=device-width, initial-scale=1">`.
  3. **Stylesheet:** Both emit `tokensToStylesheet(tokens, faces, packageStylesheet)` (`dev-render-satellite/templates/styles.ts`) with identical tokens, `.bg-surface-*`, `.text-role-*`, `.site-logo`, `.site-menu` rules, and verbatim `site.css` last. Only `@font-face` `url()` prefix differs (`fonts/<name>` in `preview.css` vs. `/assets/fonts/<name>` in `site.<hash>.css`).
  4. **Fonts & logo:** Both call `copyPackageFonts` (identical `.woff2` bytes) and `logoDimensions` (identical `logo.svg` bytes and `width`/`height` attributes). Served over HTTP via `serveStatic(previewDir, null)` (`_shared/libraries/static-http.mjs`), every font and logo URL resolves to identical bytes.
- **What differs (4 items, none breaking header geometry over HTTP):**
  1. **Route path (`<slug>.html` vs. `/`):** Prepare writes `06-images/preview/<slug>.html` (home's sitemap slug, e.g. `home.html`), not `index.html`. In `_shared/libraries/page-measure.mjs` (`JS_LABEL_LINES` `isBrand`), `<a href="/">` matches `a.pathname === '/'` against `location.origin` — identical over `serveStatic` HTTP, but **broken under `file://`**.
  2. **Photo-free body (`photos: []`):** `heroFigures([])` is empty; only body-photo overflow (not a header defect) is absent.
  3. **Font preloads:** Prepare preloads all faces; dist preloads `first_screen: true` only. Identical after `settlePage` (`await document.fonts.ready`).
  4. **Favicon (`../favicon.png`):** Returns 404 under `serveStatic(previewDir)`, ignored by `measurePhoneHeader`/`measureHeaderFit`.
- **Lifecycle defect to fix:** `pinnedRendererViolations` currently runs at the top of `check-site-design.ts` (before `validateSitePackage`) and deletes `scratch` immediately in `finally`. Keeping `scratch` alive only until header measurement finishes — and running measurement only after static, render, and prepare checks pass — avoids rendering twice and avoids launching Chromium on broken packages.

---

## Q1 (#863): How Header Fit Becomes Known at Save

### 1. Pick, Reason, and Cost

**Systems loop.** Producer: `design-satellite-homepage` (`units/site-design.md`, `repairs/site-design-repair.md`) writes `chrome.html`, `site.css`, `logo.svg`, and fonts. Current sensor: rendered review (`prepare-rendered-review.ts` -> `satellite-site-capture.ts` -> `verify-rendered-review.ts` `measuredStateFailures`), firing only after full photo generation, site build, and multi-page capture. In `#863`, 7 of 10 packages passed save and paid full build-capture-review-repair loops.

**Pick: Option (a)** — measure the scratch prepare preview's home page at save using `page-measure.mjs` (`measurePhoneHeader`, `measureHeaderFit`) over `serveStatic(previewDir, null)` with **one** `launchIsolatedBrowser()` per `check-site-design.ts <site_root>` run (only after static, render, and prepare checks pass), judged by **one shared executable function** extracted from `verify-rendered-review.ts` (`measuredStateFailures`) into `_shared/libraries/header-fit.ts` and imported by both `check-site-design.ts` and `verify-rendered-review.ts` (signpost `3a`).

- **One rule for writer and checker:** Add `SITE_PACKAGE_HEADER_FIT` to `sitePackageRules()` in `_shared/libraries/site-design.ts`, stating the exact measured conditions. `design-instructions.test.ts` and `site-package-rules-context.test.ts` automatically verify agreement and inject it once into both `site-design.md` and `site-design-repair.md`.
- **Output:** Print one `SITE_PACKAGE_HEADER_FIT: <width>px <failure>` line per violation (e.g., `360px toggle_visible is false`, `360px overflow_x_px is 42`, `1024px wrapped is true`) and exit 1.
- **No change to `page-measure.mjs` in this leaf:** Preserves `measurementIdentity()` SHA-256 (`satellite-site-capture.ts`), keeping all committed capture fixtures valid (see Pitfalls).
- **Cost:** Low — one ~60-line shared judge module (`_shared/libraries/header-fit.ts`), small lifecycle refactor in `pinned-renderer-check.ts` and `check-site-design.ts`, one rule line in `site-design.ts`. Consumer runtime: ~1.5–2 s per save (one Chromium launch, 4 viewport evals, no screenshots since `pngPath` is optional in `measurePhoneHeader`/`measureHeaderFit`), avoiding full build-capture-repair loops.

### 2. Rejected Options and Reasons

- **(b) Deterministic CSS AST rules at save (no browser):** Cannot compute rendered glyph widths, webfont metrics, SVG intrinsic aspect, or flex wrapping at 360px. Creates a second, disagreeing definition of "fits" beside `measuredStateFailures` (violates signpost `3a`), with both false positives and false negatives. Reverses opening-map C's pre-code preference now that code verification shows prepare preview renders exact header bytes and Q3 isolates merge-suite load.
- **(c) Renderer-owned header layout CSS:** Conflicts with `dev-render-satellite/templates/styles.ts` (`packageStylesheetLines`, `renderer-package-cutover` D6), where layout/typography are model-owned and `site.css` appends last to avoid a shared network fingerprint (`#623`). Package `chrome.html` has no fixed header layout classes beyond `details.site-menu` and `img.site-logo`.

### 3. Evidence (2026-11-23)

- `better-than-training`: `_shared/scripts/check-site-design.ts`, `_shared/libraries/pinned-renderer-check.ts` (`pinnedRendererViolations`), `dev-render-satellite/scripts/site-package-render.ts` (`renderSitePackage`, `checkPackagePagesRender`), `dev-render-satellite/templates/styles.ts` (`packageStylesheetLines`, `tokensToStylesheet`), `_shared/libraries/page-measure.mjs` (`EXPR_PHONE_HEADER`, `EXPR_HEADER_FIT`, `measurePhoneHeader`, `measureHeaderFit`, `JS_LABEL_LINES`), `test-audit-satellite-network/scripts/verify-rendered-review.ts` (`measuredStateFailures`, `requireMeasuredJudged`), `_shared/libraries/satellite-site-capture.ts` (`measurementIdentity`, `stateCaptureJobs`), `_shared/libraries/site-design.ts` (`sitePackageRules`), `design-satellite-homepage/test/design-instructions.test.ts`.
- `practitioner`: `INTAKE.md` `#863` (7 of 10 packages overflowed/broke at 360px after passing `check-site-design`); commits `7d13ac9f8a` (`package-chrome-measure`), `f08e0d182b` (`measurementIdentity`), `9259358749` (`header_fit.label_lines`).
- `operator`: `INTAKE.md` `2026-11-23 /chart-issues` (systems view, remove redundancies, no flaky tests); `forks/signposts.md` `1a`, `3a`, `5a`, `6a`.

### 4. Pitfalls and What Removes Each

1. **Mid-word brand-break blind spot (CRITICAL CODE FINDING):** `dev-render-satellite/templates/styles.ts` emits `.text-role-heading { overflow-wrap: anywhere; }`. When a squeezed brand wordmark splits mid-word inside an `overflow: visible` header, `EXPR_PHONE_HEADER` (`brand_clipped`, `overflow_x_px`, `toggle_visible`) and `measuredStateFailures` **both pass** (`label_lines` explicitly excludes the brand via `isBrand`).
   - *Removal:* Do NOT silently edit `page-measure.mjs` inside this leaf without handling `measurementIdentity()` invalidation (see Fixtures below). Either track a follow-up leaf adding `brand_broken` (reusing `JS_LABEL_LINES` `lineCount(wordRects) > 1` on brand text nodes) to `page-measure.mjs` + shared `measuredStateFailures` + capture fixture re-measurement (`LESSONS.md` 2026-11-13), OR remove `overflow-wrap: anywhere` from brand elements in the renderer/package contract.
2. **Running browser on broken packages or `--network` mode:** `pinnedRendererViolations` runs before `validateSitePackage` today; `--network` checks cross-site text only.
   - *Removal:* Gate header measurement on `violations.length === 0 && pinViolations.length === 0` in single-site mode only; never launch a browser in `--network` mode.
3. **Opening preview via `file://`:** Breaks `isBrand` (`a.origin === location.origin && a.pathname === '/'`).
   - *Removal:* Always serve `scratch/<siteId>/06-images/preview/` through `serveStatic(previewDir, null)` and measure `${server.origin}/${homeSlug}.html`.
4. **Missing browser binary on a host:** `launchIsolatedBrowser()` throws `BrowserUnavailableError` (`BROWSER_UNAVAILABLE`).
   - *Removal:* Surface as loud refusal (exit 1/non-zero), never silently pass.

### 5. Extra Questions Not Asked

1. Should `#863`'s mid-word wordmark break (`overflow-wrap: anywhere` on `.text-role-heading` escaping `EXPR_PHONE_HEADER`) be closed in this chart (second leaf touching `page-measure.mjs` + `measuredStateFailures`) or filed as a separate seed?
2. Should `check-site-design.ts` also check `menu-open` at 390px on the same already-launched browser (~150 ms extra), or keep save scope strictly to `header` fit?

---

## Q2: Which Header Widths Does the Save Measure Cover?

### 1. Pick, Reason, and Cost

**Pick: All four widths the review measures — `[360, 390, 1024, 1440]`** (export one shared constant `HEADER_FIT_WIDTHS = [360, 390, 1024, 1440]` and phone/desktop split `< 1024` from `_shared/libraries/header-fit.ts`, imported by `check-site-design.ts` and `verify-rendered-review.ts`; see Recorded Fixtures below on why `satellite-site-capture.ts` is left untouched in this leaf to preserve `measurementIdentity()`).

- **Systems reason:** Measuring only `[360, 390]` creates a whack-a-mole loop: fixing 360px by altering media queries, hiding `.site-menu`, or shrinking the nav bar can break 1024px (`form: "both"`, `wrapped: true`, `broken_labels > 0`, `overflow_px > 0`), pass save, and still fail rendered review after a full build.
- **Cost:** Near zero marginal cost. The fixed cost is launching Chromium once (~1 s); measuring 1024 and 1440 on the same localhost page via `measureHeaderFit` (with `pngPath = undefined`, no screenshots) adds ~150–300 ms and zero extra browser launches.

### 2. Rejected Options and Reasons

- **Phone widths only (`[360, 390]`):** Leaves desktop header regressions (`form: "both"`, `wrapped`, `broken_labels`, `overflow_px`) caught only at late rendered review for ~200 ms of saved time, and splits the review's single `header` contract in half.

### 3. Evidence (2026-11-23)

- `better-than-training`: `satellite-site-capture.ts` (`stateCaptureJobs` runs `state: "header"` on home at `[360, 390]` via `measurePhoneHeader` and `[1024, 1440]` via `measureHeaderFit`); `verify-rendered-review.ts` (`measuredStateFailures` judges both `< 1024` and `>= 1024`); `page-measure.mjs` (`measurePhoneHeader`/`measureHeaderFit` only take screenshots `if (pngPath)`).

### 4. Pitfalls and What Removes Each

1. **Committed fixture packages failing 1024px/1440px when measured:** `homepage-chain/site-packages/site-{1,2}` were recorded before save-time header measurement.
   - *Removal:* Charting probe (or leaf plan check): run the real 4-width check on `homepage-chain/site-packages/site-{1,2}`; if either fails, verify whether it is a genuine fixture defect (re-record/fix) rather than weakening the rule.
2. **Duplicate width arrays drifting:** `[360, 390]` and `[1024, 1440]` are currently hardcoded in `satellite-site-capture.ts` and `verify-rendered-review.ts`.
   - *Removal:* Export `PHONE_HEADER_WIDTHS` and `DESKTOP_HEADER_WIDTHS` from `_shared/libraries/header-fit.ts` for `check-site-design.ts` and `verify-rendered-review.ts` (and wire `satellite-site-capture.ts` if/when `measurementIdentity()` is refreshed).

### 5. Extra Questions Not Asked

1. Does `verify-rendered-review.ts` intend to judge `label_lines` (added in `9259358749`) as a failure in `measuredStateFailures`, or keep it diagnostic-only for the reviewer model? (Keep save check identical to `measuredStateFailures` either way.)

---

## Q3: Keeping the Merge Suite Browser-Free While Proving the Save Measure

### 1. Pick, Reason, and Cost

**Systems loop.** `check-site-design.ts` is spawned dozens of times across ~9 non-header test files (`check-site-design.test.ts`, `check-site-design-reachability.test.ts`, `check-site-design-content.test.ts`, `site-design.test.ts`, `design-instructions.test.ts`, `home-display-render.test.ts`, `package-output-signatures.test.ts`, plus `run-fixture-network.ts` inside `framework:verify:cheap` under a **75 s hard timeout**). Spawning Chromium in every call would launch 40+ parallel browsers across `test:homepage-design` (`--parallel=4`) and blow `test:satellite-fixture-network`'s 75 s limit, feeding the host-load merge-red loop (signpost `6a`).

**Pick: Mirror the existing `prepare-rendered-review.ts` / `satellite-site-capture.ts` test-seam architecture:**
1. **Default ON at CLI:** `bun check-site-design.ts <site_root>` runs the real browser header measure by default (zero skill/prompt changes needed in `site-design.md`, `site-design-repair.md`, or `record-homepage-chain.ts`).
2. **Explicit test opt-out seam (`SATELLITE_DESIGN_NO_BROWSER=1` or `--no-browser`):** Pass it in the ~8 non-header CLI test files and in `run-fixture-network.ts` (`execChainDesignCheck`, mirroring how `run-fixture-network.ts` already sets `SATELLITE_REVIEW_CAPTURE_STUB=1` for its review stage). Keeps `framework:verify:cheap` at **0 browser launches** and keeps existing unit tests fast and deterministic.
3. **One focused real-browser proof test (`check-site-design-header-fit.test.ts`):**
   - Export `measurePreviewHeaderFit(previewDir, homeSlug, browser)` so all behavioral cases (clean 4-width pass, 360px overflow/hidden-toggle/clipped-brand refusals, 1024px wrapped/both/overflow refusals) share **one** `launchIsolatedBrowser()` via `openCaseBrowser()`/`closeCaseBrowser()` (`page-measure.mjs` shared-test-browser contract).
   - Add **one** CLI invocation (`bun check-site-design.ts <siteRoot>` with no opt-out env) to prove the default CLI path executes the real browser check and refuses an overflowing 360px header.
   - Total suite cost: **2 browser launches** in `test:homepage-design` (0 in `framework:verify:cheap`), zero async-`expect().rejects` wrappers (`LESSONS.md` 2026-11-21).

### 2. Rejected Options and Reasons

- **Let all ~9 existing CLI test files launch real browsers:** Adds 40+ Chromium launches under `--parallel=4`, breaks `test:satellite-fixture-network` (75 s limit in `cheap`), and directly worsens merge-suite CPU pressure (`6a`).
- **Default OFF with `--check-header` flag passed by skills:** Fragile; any direct caller, repair script, or new lane forgetting the flag silently skips header verification (violates fail-closed principle).
- **Stub-only tests with no real browser CLI proof:** Fails to prove the real `serveStatic` + `page-measure.mjs` + `runFrozenPrepare` preview wiring works end to end (`LESSONS.md` 2026-09-29).

### 3. Evidence (2026-11-23)

- `better-than-training`: `package.json` (`test:satellite-fixture-network` 75 s timeout in `framework:verify:cheap`; `test:homepage-design` `--parallel=4`); `prepare-rendered-review.ts` & `satellite-site-capture.ts` (`SATELLITE_REVIEW_CAPTURE_STUB=1`); `run-fixture-network.ts` (`execChainDesignCheck`, `SATELLITE_REVIEW_CAPTURE_STUB`); `record-homepage-chain.ts` (deletes `SATELLITE_REVIEW_CAPTURE_STUB` for real capture); `page-measure.mjs` (`openCaseBrowser`/`closeCaseBrowser`, `launchStats`); `LESSONS.md` (2026-11-21 async-expect on browser promises; 2026-09-29 last-leaf integration).

### 4. Pitfalls and What Removes Each

1. **Test helper leaking `SATELLITE_DESIGN_NO_BROWSER=1` into the real-browser CLI test:**
   - *Removal:* Explicitly `delete env.SATELLITE_DESIGN_NO_BROWSER` in the CLI proof test (same pattern as `record-homepage-chain.ts` and `run-fixtures.ts`).
2. **Async `expect().rejects` around browser promises:** Inflates await latency 50–100x (`LESSONS.md` 2026-11-21).
   - *Removal:* Assert CLI exit codes / `try/catch` directly, never wrap browser calls in `expect().rejects`.

### 5. Extra Questions Not Asked

1. Should `check-site-design-header-fit.test.ts` run in `test:homepage-design` (`rest-c`) or `test:audit-satellite-network:unit` (which already runs `page-measure*.test.ts` serially/isolated with Chromium)? Placing it in `test:homepage-design` keeps it beside `check-site-design.test.ts` (2 launches total).

---

## Leaf Placement, Dependencies, and Recorded Fixtures

- **One leaf (`header-fit-at-save`)** covers Q1, Q2, and Q3 together: extracts `_shared/libraries/header-fit.ts` (widths + `measuredStateFailures`), wires `pinned-renderer-check.ts` + `check-site-design.ts` + `site-design.ts` (`SITE_PACKAGE_HEADER_FIT`), updates `verify-rendered-review.ts` to import the shared contract, passes `SATELLITE_DESIGN_NO_BROWSER=1` in the non-header CLI tests + `run-fixture-network.ts`, and adds `check-site-design-header-fit.test.ts`.
- **Dependencies:** **None.** Independent of `#857` (`photo-as-supplied`, disjoint CSS rule vs. browser header fit).
- **Optional follow-up leaf (closing the mid-word brand-break blind spot in `EXPR_PHONE_HEADER` + wiring `satellite-site-capture.ts` to `HEADER_FIT_WIDTHS`):** Separate leaf because editing `page-measure.mjs` or `satellite-site-capture.ts` changes `measurementIdentity()`.
- **Recorded fixtures & paid launch impact:**
  - `satellite-site-capture.ts` (`MEASUREMENT_SOURCE_FILES`) hashes `page-measure.mjs`, `satellite-site-capture.ts`, and `prepare-rendered-review.ts`. Leaving all three files untouched in `header-fit-at-save` keeps `measurementIdentity()` unchanged -> **0 stale recorded capture fixtures and 0 paid launches**.
  - If the follow-up leaf edits `page-measure.mjs` / `satellite-site-capture.ts` to add `brand_broken`, stored `measurement_hash` values in `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/{photo-carry,nav-wrap}` go stale; re-measuring captures is local Chromium (free), while re-recording model-authored review JSONs requires a paid launch (blocked by N5 -> separate `by: standing` leaf).
  - `homepage-chain/site-packages/site-{1,2}`: run the 4-width header check as a charting/plan probe; only if a committed package fails header fit does it need re-recording (paid, N5).
