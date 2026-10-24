# Fit rules

## Question

- Q1: Does the image size cap apply to every `img` or only to `.hero-photo` and `.photo-inline img`?
- Q2: Is a page-level `overflow-x: hidden/clip` backstop added?
- Q3: How does the hero-plain banner move the photo below the title at narrow widths?
- Q4: How do wide markdown tables stop widening the page?

### Carries

- Intake #320, #334, #335 (INTAKE.md). Merged map: [../slots/map-merged.md](../slots/map-merged.md). Rebuttals: [../slots/map-rebuttal-B.md](../slots/map-rebuttal-B.md), [../slots/map-rebuttal-C.md](../slots/map-rebuttal-C.md).

## Findings

- None of the three is fixed on framework main 1.8.4: `templates/styles.ts::tokensToStylesheet` has no `img`, `figure`, `table` rule; `.hero-plain > .container { display:flex; justify-content:center }` has no wrap; `scripts/render-page.ts::createMarkdown` emits a bare `<table class="text-role-body">`; `photoImg` emits `width="1600" height="900"` (A,B,C; better-than-training, read 2026-10-21).
- Q1: class `.site-logo { height:2rem; width:auto }` outranks a type `img` rule (MDN Specificity, https://developer.mozilla.org/en-US/docs/Web/CSS/Specificity, read 2026-10-21), so the logo keeps its height (A,B,C after B's rebuttal). `max-width:100%` can only cap a logo wider than its link (B,C).
- Q2: a backstop clips unreachable content and hides overflow from the rendered-review measurement `page-measure.mjs::EXPR_OVERFLOW` (A,B,C). Sticky interaction unverified (C).
- Q3: flexbox automatic minimum size (https://www.w3.org/TR/css-flexbox-1/ §4.5, read 2026-10-21) keeps an item at its min-content width, so wrap alone still overflows with an uncapped photo or an unbreakable title word (B,C). The header already uses wrap plus `min-width:0` in styles.ts (C).
- Q4: CSS-only `table{display:block}` (the consumer's local 1.8.6 change) has unproven assistive-tech semantics (B,C, no primary source found). Wrapper must open in `table_open` and close in `table_close` so `parseBodyBlocks` block concatenation still equals `markdownBodyToHtml` (B,C). No built-HTML table reader exists among paragraph tools; `humanizer-validator/scripts/lib/paragraph-splitter.ts::markdownTableBlock` reads markdown (A).
- Off route: `srcset` (A,B,C), `<pre>` and long unbreakable words (no report; A; C raised as scope question).

## Taken

A's pick under autopilot, 2026-10-21:

- Q1: 1a, global `img { max-width: 100%; height: auto; }`. Reason: removes the defect class for hero, inline and any future image emitter with one rule. Rejected: scoped photo selectors (reopens the defect for each new emitter). Removes the trap: done-criterion that the site logo's rendered height is unchanged at 360 and 1440. No standing dissent (B withdrew).
- Q2: 2a, no page-level overflow backstop. Reason: fixes causes instead of hiding them from the review gate. Rejected: `overflow-x: hidden/clip` on html/body. Binding: the leaf adds no `overflow` rule on `html`, `body` or `.container`.
- Q3: 3a, `.hero-plain > .container` gains `flex-wrap: wrap` and a row gap, and its direct children get `min-width: 0`, so the desktop row stays when it fits and the photo wraps below the title when it does not. Rejected: breakpoint column (changes tablet layout); wrap alone (fails flexbox automatic minimum). Removes the trap: element-rect done-criteria at 360 and 1440 with a long title.
- Q4: 4a, `createMarkdown` emits `<div class="table-scroll">` before `<table class="text-role-body">` and `</div>` after `</table>`; styles.ts adds `.table-scroll { max-width: 100%; overflow-x: auto; }`. Reason: table keeps native display and semantics, scrolling lives on the wrapper. Rejected: CSS-only `display:block` (unproven semantics), `table-layout: fixed` reflow (unreadable columns, still overflows on long cells), clipping or shortening content.
