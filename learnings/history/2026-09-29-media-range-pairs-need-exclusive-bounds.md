# 2026-09-29: complementary media queries need exclusive range bounds

## Case

site-nav's styles.ts emitted `@media (max-width: 70rem)` for the collapsed
menu presentation and `@media (min-width: 70rem)` for the desktop nav row.
Both match at exactly 1120px: on pinned-bar pages every nav surface was
`display:none` at once, and on pinned/static pages the `position:fixed`
menu panel was forced visible unconditionally, covering the viewport with
no non-JS way to close it.

## Evidence

- Defect found in review A (F2), `styles.ts` lines pushing the two queries.
- Repair `ad59b9c19` switched to `@media (width < 70rem)` /
  `@media (width >= 70rem)`; `variant-geometry.test.ts` gained a test
  pinning the exclusive form and asserting the `max-width:`/`min-width:`
  literals are absent.

## Learning

When two media queries partition one range, write the bounds so exactly one
matches at the split point: range syntax `width < X` / `width >= X` (or
`min-width: X` / `max-width: X - epsilon`, which is clumsier). `max-width:X`
paired with `min-width:X` is not complementary — it is an overlap at X.
Unit-test the literal emitted strings; a zero-viewport-width probe would
also have caught this.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/983
