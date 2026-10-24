# Merged notes: cover-sizes-rule (A, B, C)

Sources: cover-sizes-rule-B.md, cover-sizes-rule-C.md, A's read of main 89cec7291.

## Q1 Rule and home

- One rule plus a worked tall-cell example in `dev-build-astro/libraries/performance-checklist.md`, section "OptimizedImage Component (Recommended)"; the "Quick Wins Checklist / Images" `sizes` item points to it (A,B,C). Rule: for `object-fit: cover`, `sizes` states the painted CSS width per breakpoint, `max(box width, box height x image width / image height)`; never multiply by DPR (B); scoped to cover so contained images keep box width (C). Example reuses the cell's own height expression, e.g. `max(335px, calc(clamp(680px, 52vw, 900px) * 1.5))` (C), or a fixed 3:2 in 320x700 giving `1050px` (B).
- Template usage note in `kit/pattern-optimized-image-template.astro`: a pointer to the checklist section (A,B); a short copy stating why it is copied, with an agreement test, because consumer passes edit components without loading the libraries (C).
- Candidate gap (C, verified by A): `localWidths` is `[400, 800, 1200, imageWidth, imageWidth*2]` capped at source width, with `imageWidth` the `width` prop when set. A cover image wired with `width` = box width (335) tops out at 1200 and never offers the 1920 source, so correct `sizes` still under-fetches. Options: always include the source width in `localWidths` (one element, removes the class; A, C option) or a rule sentence that a cover image's `width` prop is its painted width (C option, prose only).
- Rejected: computed `sizes` in the component (no box geometry in props) (A,B,C); crop-first default (editorial decision, cannot track breakpoints) (A,B,C); rule only in the template (A,C).
- Pitfalls: `min-height` is not actual height, use the real constraint (B); aspect unknown for pool-picked images, derive from imported metadata (C); the locked 1920 px derivative caps what correct `sizes` can fetch, stated in the rule (B,C).

## Q2 Finished-site review

- B and C pick: the `image-delivery` row in `test-verify/subroutines/verify/finished-site-review.md` points to the checklist rule and judges cover images against painted width from captured fields (`max(rendered_width, rendered_height x natural_width / natural_height)`), with an acceptable and an unacceptable recorded case (B,C).
- A: leave the review row unchanged in this chart. The row already defers to "accurate `sizes`" the way the kit image pattern requires, so the rule has one definition; changing the row is a model-facing input change that forces fresh paid `claude -p` re-recordings of both committed review recordings (`finished-site-review.test.ts` replays them), which needs an operator grant and a live-run leaf; #386 reports a guidance defect and the checker gap is a detection improvement beyond it.
- Evidence: `site-capture.ts` records box `rendered_width`/`rendered_height` and `oversized_pointer` only (B,C); the row's exceptions excuse "an `object-fit: cover` crop that needs extra width" (A,B,C); `finished-site-review.test.ts` replays committed `claude -p` recordings review-acceptable and review-unacceptable (A,C).

## Open questions raised

- CSS background heroes (`background-size: cover`) share the math but have no `sizes` (C).
- EmDash image pattern and remote Shopify widths also teach `sizes` (C).
- Wrong `sizes` already shipped in consumer sites (C).
- DPR of the review capture and the 2x oversized pointer (C).

## Where slots differ

- Template note: pointer (A,B) versus kept copy with agreement test (C).
- Q2: review change in scope (B,C) versus unchanged here (A).
