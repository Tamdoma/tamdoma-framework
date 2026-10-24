# Proof

## Question

- Q1: How is fit proven?
- Q2: Does the leaf add rendered-review gate integration?

### Carries

- [fit-rules.md](fit-rules.md), [release.md](release.md). LESSONS.md 2026-09-29 integration-deferred line.

## Findings

- `test/variant-geometry.test.ts` renders through `renderPage`, inlines `tokensToStylesheet` via `page.setContent`, launches headless Chromium through `_shared/libraries/browser-owner::launchTestBrowser`, and asserts `scrollWidth <= clientWidth + 1` at 360x800 and pairwise separation at 1440x900; its fixture has no photos and no table, so it misses all three defects (A,C; read 2026-10-21).
- `scrollWidth` misses overflow inside a visible flex row; element rects catch it (`page-measure.mjs::EXPR_HEADER_FIT` comment) (C).
- `framework:verify:cheap` in package.json runs no renderer browser test, so proof is the leaf's own test (A).
- The rendered-review gate `verify-rendered-review.ts::verifyRenderedReview` consumes judged findings and reads no overflow values (A,C); `site-nav-e2e-run.ts::writeReview` already feeds it pass records (B).
- Photo boxes take their size from the emitted `width`/`height` attributes before load (A; MDN aspect-ratio, read 2026-10-21 per C). Correction 2026-10-21 from leaf review: once the load fails, as it does for `/assets/` URLs under `setContent`, Chromium collapses the box to 24x18 (C's probe through `launchTestBrowser`: `naturalWidth` 0, `scrollWidth` 360 = `clientWidth` 360), so photo fixtures must decode real images (B,C).

## Taken

A's pick under autopilot, 2026-10-21:

- Q1: browser geometry in the renderer's own Playwright test, at 360 and 1440, on pages rendered through `renderPage` with the generated stylesheet: hero-image photo, inline photo, hero-plain with photo and a long title, and a wide multi-column table placed below the fold; assertions on document overflow, element rects and the wrapper's own scroll range. New cases sit outside the pairwise separation matrix. Reason: the defect is geometry and this catches it before a freeze. Rejected: CSS string assertions alone, screenshot judgment.
- Q2: no gate integration in this leaf. Reason: the gate judges findings and cannot see CSS geometry. Standing dissent (B): reuse the existing gate path as a downstream-evidence check; A keeps it out because a gate fed pass records proves nothing about fit.
- Correction 2026-10-21 (A's pick after leaf review B,C): proof fixtures decode real 1600x900 images (route-fulfilled `/assets/` requests or data-URI hrefs) and measure after decode; overflow tolerance is `scrollWidth <= clientWidth + 1`, matching `variant-geometry.test.ts`.
