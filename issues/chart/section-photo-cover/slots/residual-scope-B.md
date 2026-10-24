# Blind fork notes: residual-scope, slot B

## Q1. What remains within #379?

### Pick, reason and cost

D1. Close #379 as delivered by `satellite-renderer-1-10-3` @ `8d1ef2ae0`, with no new leaf. The reported failure was a hero tiling on an older implementation locally labelled 1.10.3. Official 1.10.3 replaces that repeating CSS background with one covering image. Making section photos visible is a different product change, not the missing part of this report.

Cost: consumers still need the correct official renderer bytes through their supported upgrade process. Upstream closure does not establish that the reporter's network was repaired. Preserve the delivery evidence and the measurement's limits in the closure record.

### Rejected options

- O1. A leaf making section photos visible and covering. It must change the card/layout treatment that currently hides the background. That expands #379 from fixing a reported hero seam into changing body-section design. Under the carried autopilot scope, do not import that new work.
- O2. A leaf only adding an exact-size hero regression test. The dimensions do not select a separate code path, and the existing image-cover mechanism handles them. No residual product failure has been demonstrated. An exact fixture could strengthen evidence, but its absence alone does not justify a new leaf or frozen renderer release.
- O3. The earlier section-cover-only leaf. It changes an obscured background without fixing the reported hero or establishing a visible section defect. Its painted-pixel criterion lacked a demonstrated exposed region, as identified in `leaf-review-B.md`, F2.

### Evidence, tier, source and date

- E1. Operator-placed material, 2026-10-23: `INTAKE.md`, original #379 Observation and Reproduction, names a 1312×1199 hero photo on `/contact-information` at viewport 1440. It explicitly describes the consumer's locally modified older renderer. It does not report a section-photo visibility failure.
- E2. Operator-placed fork context, 2026-10-23: `forks/residual-scope.md`, Question, reports equal section/card boxes at 360 and 1440 and a hero image filling its box. Those measurements were supplied to this review. I did not rerun them or inspect their capture artifacts.
- E3. Primary repository code, inspected 2026-10-23: `scripts/render-page.ts`, `bodyWithPhotos`, puts all section content inside a normal full-width `bg-surface-card` child. `templates/styles.ts`, `schemeDecls` and `tokensToStylesheet`, supplies its surface background. `scripts/tokens-css.ts`, `hexString` and `parseTokensYaml`, parses surfaces as six-digit hex colours, so the card background is opaque. This corroborates the occlusion mechanism behind the supplied measurement.
- E4. Primary distributed code, inspected 2026-10-23: `renderers/1.10.3/render.js`, `heroBgImg`, `heroModule`, and its emitted `.hero-has-photo .hero-bg` rule, contains the image implementation with absolute full-box dimensions and `object-fit: cover`. The rule has no special case for photo width 1312 or height 1199.
- E5. Primary repository tests, inspected 2026-10-23: `test/hero-photo.test.ts`, criterion-3 suite, already exercises hero variants, home and inner pages, 360/1440 widths, and light/dark schemes, including image-box coverage and overflow checks. No literal 1312/1199 case or explicit decode check was found there. Tests were not run in this review.

Premise assessment: the inspected code supports an opaque child obscuring the section background in the supplied equal-box measurements. It does not establish the universal statement that no section pixel is ever painted. The background is obscured, and the measurements cover particular layouts. Likewise, the supplied hero rectangle and cover-style observation corroborate the delivered mechanism but alone do not prove successful image decoding or the original consumer's rendered result. Neither limitation demonstrates a remaining #379 implementation defect.

### Pitfalls and what removes them

- R1. Treating the earlier section hypothesis as user-reported work. Remove it from this chart's delivery claim. Do not change section visibility under #379.
- R2. Calling a rectangle measurement a decoded-image proof. If the closure cites the exact-size measurement as a visual reproduction, confirm successful decoding and retain a capture showing the image. Otherwise describe it only as a geometry/style observation and cite the existing delivery for the fix.
- R3. Equating a consumer's version label with official bytes. Distinguish the local cut in the report from official frozen 1.10.3. Do not claim consumer rollout or network repair.
- R4. Repeating unsupported photo provenance. Original-photo availability remains unverified. A same-dimensions substitute is a controlled fixture, not the original photograph.

### Additional question

Q2. Did the supplied hero measurement verify decoding and retain a visible capture? This affects how strongly its evidence can be described, not whether a new implementation leaf is needed. Use the existing delivery evidence if that measurement proves only geometry.
