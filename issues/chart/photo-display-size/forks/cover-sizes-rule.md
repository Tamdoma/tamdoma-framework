# Object-cover sizes rule (#386)

## Question

### Q1 What rule do the build instructions teach for `sizes` on an `object-cover` image, and where does it live?

The incident set `sizes` to the cell width; a landscape photo covering a tall cell paints wider than the cell. Options include one rule plus a worked example in the build skill's image guidance, a computed `sizes` in the image component, or a crop-first default.

### Q2 Does the finished-site review's image check judge the same painted width?

The `image-delivery` row of the finished-site review judges whether each image is delivered near its rendered size. Decide whether it states or points to the same painted-width rule, and how writer and checker keep one rule definition.

### Carries

- Intake: ../INTAKE.md, Source #386.
- Shared opening map: ../../satellite-binding-seed/slots/map-merged.md section "#386 sizes guidance"; rebuttals ../../satellite-binding-seed/slots/map-rebuttal-B.md and map-rebuttal-C.md.
- Locks: route lifecycle (autopilot). Fork undersized-photo taken: photo intake keeps the 1920 px resize width, so the largest local derivative is 1920 px wide.
- Standing design rule: "Writer and checker share one rule definition" in /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

## Findings

- `dev-build-astro/libraries/performance-checklist.md` teaches only box or viewport `sizes` (`100vw`, `(max-width: 768px) 100vw, 50vw`) in "OptimizedImage Component (Recommended)" and the remote-image example; "Quick Wins Checklist / Images" says only "Provide `sizes` attribute for responsive images". No object-fit or painted-width rule exists anywhere under `.claude/skills` (Explore grep, spot-checked, 2026-10-24, BT).
- `dev-build-astro/kit/pattern-optimized-image-template.astro` passes `sizes` through and builds local candidates 400/800/1200 plus rendered width and 2x, capped at source width; its usage comment item 6 repeats the two box/viewport examples (BT).
- `test-audit-technical-seo` carries no `sizes`, `srcset` or Picture guidance (grep, BT); the incident's technical-SEO pass did not read a framework rule for `sizes`.
- `test-verify/subroutines/verify/finished-site-review.md` row `image-delivery` asks for "accurate `sizes`" and lists "an `object-fit: cover` crop that needs extra width" as an allowed exception to the oversized pointer; `site-capture.ts` records `rendered_width` as the box width (BT). No under-fetch rule for cover images.
- `dev-build-astro/test/remote-image/run.js` reads the checklist's "For remote images" section and asserts the fixture's local `sizes` is `100vw` (BT).
- Context-delivery recordings under `.claude/hooks/tests/fixtures/context-delivery/recordings/` include reads of performance-checklist.md (BT, grep); whether a text change invalidates them is open.
- `_shared/libraries/impeccable-design-contract/reference/adapt.md` and `optimize.md` also show box/viewport `sizes` examples (BT).

## Taken

Picked by A under autopilot, 2026-10-24 (not operator words). Merged notes: ../slots/cover-sizes-rule-merged.md; rebuttals ../slots/cover-sizes-rule-rebuttal-B.md, ../slots/cover-sizes-rule-rebuttal-C.md.

- Q1, 1a: one rule plus a worked tall-cell example lives once in `dev-build-astro/libraries/performance-checklist.md`, section "OptimizedImage Component (Recommended)". Rule: for an `object-fit: cover` image, `sizes` states the painted CSS width at each breakpoint, `max(box width, box height x image width / image height)`, using the real layout constraint (not a copied `min-height`) and the active source's aspect; `sizes` is never multiplied by DPR; contained images keep box-width `sizes`; correct `sizes` cannot exceed the 1920 px intake derivative, and the rule says so. The example reuses the cell's own height expression, e.g. `max(335px, calc(clamp(680px, 52vw, 900px) * 1.5))` for a 3:2 photo. The "Quick Wins Checklist / Images" `sizes` item and the `kit/pattern-optimized-image-template.astro` usage note on `sizes` point to that section by name instead of carrying their own rule. Reason: the checklist is what image-wiring phases load, one definition, no code. Rejected: computed `sizes` in the component (no box geometry in props), crop-first default (editorial, cannot track breakpoints), rule only in the template, a kept copy in the template (second definition needing an agreement test; consumer repos vendor the same `.claude/` tree, so the pointer resolves there). Standing dissent: C keeps a short template copy with an agreement test.
- Q1 candidate gap, 1a: `kit/pattern-optimized-image-template.astro` `localWidths` always includes the source's own width, so a cover image wired with a `width` prop below half its source still offers the full source. Reason: removes the gap in code; correct `sizes` is useless without a wide enough candidate. Rejected: a prose rule that a cover image's `width` prop is its painted width (B: `width`/`height` also drive emitted dimensions and aspect).
- Q2, 2b: the finished-site review's `image-delivery` row and its recordings stay unchanged in this chart. Reason: #386 reports the build guidance; changing the row is a model-facing input change that forces fresh paid re-recordings of both committed review recordings (`finished-site-review.test.ts`) under an operator grant, a live-run leaf and a wait, for a detection improvement the report did not ask for. Recorded as a known, deferred detection miss (C correction): the row's operative test compares the delivered candidate with capture's box `rendered_width` and excuses "an `object-fit: cover` crop", so an under-fetched cover image like the incident's passes review today. Standing dissent: B and C both pick changing the row to point to the checklist rule and judge painted width with an acceptable and an unacceptable recorded case.
