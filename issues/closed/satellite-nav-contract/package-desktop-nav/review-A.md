# review-A.md — package-desktop-nav initial review

- Base: `bee577fdb5` (origin/main at review). Reviewed head: `fabc7ace52`.
- Verify receipt: `akrogon verify` green on `fabc7ace52` (checks: `framework:verify:cheap` incl. `test:satellite-fixture-network`, typecheck lanes, lint, scan lanes — all pass).
- Diff inspected: 100 files, +26678/−260. Read first: `brief.md`, `design.md`, `plan.md` (incl. Implementation notes), `implementation/report.md`, ponytail. Confirmed the 1.13.3→1.13.4 retarget after upstream `bee577fdb5`.

## Judged surface

- `site-design.ts` — `nav_links` in chrome bindings + at-most-once count + `SITE_PACKAGE_HEADER` (deepest text-node host, `.closest('header'|'.site-header'|'.site-topbar')`, gated on exactly-one `{{{nav}}}`); rule line added and repasted into both `.md` rule blocks (agreement test green).
- `site-package-render.ts` — `packageNavItemsHtml` extraction keeps `<li>`s identical; `navLinks` threaded through both context constructors; `{{{nav_links}}}` emits `<nav class="site-nav"><ul>` with no script.
- `page-measure.mjs` — `EXPR_HEADER_FIT` rewritten to the form contract; document-scope hooks deduped; `rows` 4px bucketing; `wrapped` needs a ≥2-link row; `broken_labels` per-word Range multi-top/viewport-straddle; `navBound` chain matches P-D5.
- `verify-rendered-review.ts` — `measuredStateFailures(state, measured, width)`; header judged at all widths (old `width<1024` gate removed); phone subset deleted; `missing field:` details preserve the recapture halt.
- `satellite-site-capture.ts` — stub + width dispatch (`<1024` phone, else new desktop measure).
- `render-sites.ts` + `renderers/1.13.4/` + `expectations/1.13.4.json` + re-captured audit-evidence manifest — freeze script output, runtimes `["1.4.4","1.4.3"]`.
- Tests: criterion suite green (`check post-rebase: 0` 150 tests; `check w1-measure: 0` 33; `check desktop-nav-2: 0` 6; `check sweep-render-2: 0` 230; `check sweep-audit: 0`; `check sweep-design: 0` 105; `check post-rebase-fixtures: 0` incl. `gate-desktop-oldshape-2026-q2`).
- `Test-Change` trailers all cite real sources (staging bugs verified in Chromium; 9-link seeded menu verified against rendered dist).
- AREA.md: all named paths exist (verified above); only the nav contract bullet changed.
- Sole `measuredStateFailures` caller is `requireMeasuredJudged`; no other product consumer reads desktop `header_fit`.

## Fix

**F1 — `overflow_px` drops leftward clip (regression vs the old measure).**
Realistic source: any package CSS that pushes the nav left of its bound — e.g. `nav.site-nav{margin-left:-12rem}` in the site stylesheet, a real design-lane output. Consequence today: a broken desktop nav renders clipped left and the review passes it — `check left-bleed-repro: 0` (log `implementation/check-left-bleed-repro-1793299040963-3059796.log`) shows `{"form":"inline",…,"overflow_px":0}` on the real 1.13.4 dist. The removed expression counted `br.left - r.left`; the rewrite keeps only `r.right - boundRight`. Hits criterion 5/the `overflow_px` contract the rubric (`rendered-satellite-review.md`: "the nav extends past its row") and the verifier's `overflow_px > 0` judgment — the left half of that contract is now unmeasured. Repair: add `Math.max(bound.left, 0) - r.left` to the overflow fold in `EXPR_HEADER_FIT` plus one left-clip case in `page-measure.test.ts`.

## Nits

- N1 `wrapped` counts rows across *all* visible hooked lists — two single-row lists sharing a top (a secondary header `ul` beside `nav.site-nav`) could report `wrapped` though no list wrapped. Needs a two-list chrome to reproduce; none exists today. Promote to Fix if a real package produces the false positive.
- N2 `broken_labels` reads `a.childNodes` text nodes only — a link wrapping its label in a `<span>` escapes the check. The renderer emits plain-text anchors (`packageNavItemsHtml`), so unreachable from real output today.
- N3 `{{{nav}}}` inside an HTML attribute or comment isn't found by the element search → `SITE_PACKAGE_HEADER` silently skips. Downstream measure still fails the invisible nav (`form: none`), so no unjudged path exists.
- N4 `frozenRender` helper duplicated between `package-freeze.test.ts` and `package-desktop-nav.test.ts` (~18 lines); test-internal, no consequence.

## Verdict

`fix` — F1 is a real, reproduced regression in a judged field.
