# Header Fit at Design Save — Slot C Rebuttal

Disagreements and explicit positions on the four "Where slots differ" items and Q4 from `header-fit-merged.md`.

## 1. Width list home (Q2) — adopt B's one-home import now

**Final position:** Export `PHONE_HEADER_WIDTHS` and `DESKTOP_HEADER_WIDTHS` once from `_shared/libraries/header-fit.ts` and import them into `satellite-site-capture.ts`, `verify-rendered-review.ts`, and `check-site-design.ts` in this leaf.

**Reason:** Verified in `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (`measurementIdentity` check) and `.claude/skills/_shared/libraries/satellite-site-capture.test.ts`: no committed test ties a stored recording to the live `measurementIdentity()` hash, so importing the shared list into `satellite-site-capture.ts` breaks zero tests and satisfies signpost `1a`/`3a` immediately with no duplicate literals left behind.

## 2. Seam name (Q3) — adopt A/B's `SATELLITE_REVIEW_CAPTURE_STUB=1` with two caller guards

**Final position:** Reuse `SATELLITE_REVIEW_CAPTURE_STUB=1` (with one stderr notice) instead of adding a new env name, **provided** two caller call sites are updated explicitly.

**Evidence & consequence:**
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`execChainDesignCheck`) spawns `check-site-design.ts` *before* the review stage where `SATELLITE_REVIEW_CAPTURE_STUB=1` is currently set; leaving `execChainDesignCheck` without the stub launches Chromium inside `test:satellite-fixture-network` (`framework:verify:cheap`, 75 s hard limit).
- `.claude/workflow/scripts/record-homepage-chain.ts` deletes `SATELLITE_REVIEW_CAPTURE_STUB` only before the review capture, not before `check-site-design.ts`; a caller env carrying the stub would silently skip save-time header measurement during chain recording.

**Reason:** One stub name removes config sprawl; setting it in `execChainDesignCheck` and deleting it before design-check in `record-homepage-chain.ts` prevents both cheap-lane timeouts and blind recordings.

## 3. Proof location (Q3) — reject B's `package-desktop-nav.test.ts` placement; keep a dedicated CLI + library test

**Final position:** Prove save-time header fit in `_shared/scripts/check-site-design-header-fit.test.ts` (under `test:homepage-design`): one shared `launchIsolatedBrowser()` (`openCaseBrowser`/`closeCaseBrowser`) over real prepare previews for all 4-width pass/fail cases, plus one real CLI invocation (`bun check-site-design.ts <site_root>` with `SATELLITE_REVIEW_CAPTURE_STUB` deleted).

**Evidence:**
1. `.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts` does **not** share one browser launch — it calls `pageMeasure.launchIsolatedBrowser()` 10 separate times (one per test). Adding a case there does not ride an existing launch.
2. `package-desktop-nav.test.ts` lives under `dev-render-satellite/test/` and calls `renderSitePackage` + `pageMeasure` directly; it never spawns `_shared/scripts/check-site-design.ts`.

**Consequence if built as B proposes:** A wiring bug in `check-site-design.ts` or `pinned-renderer-check.ts` (inverted stub check, premature scratch cleanup, missing `SITE_PACKAGE_HEADER_FIT` print, or missing exit 1) passes `package-desktop-nav.test.ts` and ships silently broken (`LESSONS.md` 2026-09-29; `standing-design.md` real-boundary proof).

**Reason:** Proving at the real `check-site-design.ts` CLI boundary catches save-path wiring defects while keeping total added cost to 2 launches (0 in `cheap`).

## 4. Site 4's mid-word brand break (Q4) — remove the renderer CSS footgun rather than blocking on a paid 84-capture re-record

**Final position:** Do not add a required `brand_broken` field to `page-measure.mjs` / `measuredStateFailures` inside `#863` (or block `#863` on a paid re-record under N5). Instead, remove the cause at the renderer: reset `overflow-wrap: normal` on header brand text at zero specificity in `.claude/skills/dev-render-satellite/templates/styles.ts` (`packageStylesheetLines`) for new renderer versions (signpost `8a`), and keep any package-authored `word-break` sensor as an optional later leaf once N5 lifts.

**Evidence:**
- `dev-render-satellite/templates/styles.ts` (`packageStylesheetLines`) injects `.text-role-heading { color: var(--fg-heading); overflow-wrap: anywhere; }`. A brand wordmark using `.text-role-heading` inherits `overflow-wrap: anywhere`, so squeezing it at 360px silently splits words instead of overflowing or clipping.
- Adding a required field to `measuredStateFailures` (`test-audit-satellite-network/scripts/verify-rendered-review.ts`) throws `REVIEW_CAPTURE_RECAPTURE: missing field` on all 84 committed phone captures under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review` — requiring a paid re-record currently denied by N5.

**Consequence if built as B proposes:** Either the leaf stalls behind N5, or `#863` lands while the renderer still injects `overflow-wrap: anywhere` onto header wordmarks and continues generating mid-word breaks.

**Reason:** Removing `overflow-wrap: anywhere` from header brand text eliminates the renderer-injected cause immediately with zero stale recordings; an overflowing wordmark then triggers existing `overflow_x_px` / `brand_clipped` checks at both save and review.
