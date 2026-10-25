# Design: cover-image-sizes

## Binding decisions, verbatim

From chart photo-display-size, fork cover-sizes-rule (`issues/chart/photo-display-size/forks/cover-sizes-rule.md`), picked by A under autopilot on 2026-10-24 (not operator words):

### Q1 Rule and home

1a: one rule plus a worked tall-cell example lives once in `dev-build-astro/libraries/performance-checklist.md`, section "OptimizedImage Component (Recommended)". Rule: for an `object-fit: cover` image, `sizes` states the painted CSS width at each breakpoint, `max(box width, box height x image width / image height)`, using the real layout constraint (not a copied `min-height`) and the active source's aspect; `sizes` is never multiplied by DPR; contained images keep box-width `sizes`; correct `sizes` cannot exceed the 1920 px intake derivative, and the rule says so. The example reuses the cell's own height expression, e.g. `max(335px, calc(clamp(680px, 52vw, 900px) * 1.5))` for a 3:2 photo. The "Quick Wins Checklist / Images" `sizes` item and the `kit/pattern-optimized-image-template.astro` usage note on `sizes` point to that section by name instead of carrying their own rule. Reason: the checklist is what image-wiring phases load, one definition, no code. Foreclosed: computed `sizes` in the component (no box geometry in props), crop-first default (editorial, cannot track breakpoints), rule only in the template, a kept copy in the template (second definition needing an agreement test; consumer repos vendor the same `.claude/` tree, so the pointer resolves there). Standing dissent: seat C keeps a short template copy with an agreement test.

### Q1 candidate gap

1a: `kit/pattern-optimized-image-template.astro` `localWidths` always includes the source's own width, so a cover image wired with a `width` prop below half its source still offers the full source. Foreclosed: a prose rule that a cover image's `width` prop is its painted width (`width`/`height` also drive emitted dimensions and aspect).

### Q2 Finished-site review

2b: the finished-site review's `image-delivery` row and its recordings stay unchanged. Known, deferred detection miss: the row compares the delivered candidate with capture's box `rendered_width` and excuses "an `object-fit: cover` crop", so an under-fetched cover image passes review today. Standing dissent: seats B and C pick changing the row.

### Exclusions

The photo-intake size hold (fork undersized-photo) belongs to leaf undersized-photo-hold. The 1920 px intake resize width is locked unchanged by that fork. Not in this leaf: `test-verify/subroutines/verify/finished-site-review.md`, `_shared/libraries/finished-site-review/site-capture.ts`, `_shared/libraries/impeccable-design-contract/`, the EmDash image pattern, remote image widths, CSS background covers.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation for this leaf: no model or outside call, no new machinery, no live run. Done-criterion 1 is guidance text, proven by review of the named sections; no presence test of prose. Done-criterion 2 is new component behavior, proven by the cheapest test at the real boundary, an Astro build of a fixture page through the template, using the existing `dev-build-astro/test/remote-image` fixture site and runner (`bun run test:remote-image`), which already builds a local image through the template and reads its emitted attributes; one deliberate break (removing the source-width candidate) turns it red. The test reads the source width from the fixture image, not a hand-copied number.

## Leaf architecture

Owned surfaces: `.claude/skills/dev-build-astro/libraries/performance-checklist.md` (sections "OptimizedImage Component (Recommended)" and "Quick Wins Checklist / Images"), `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro` (`localWidths` and the usage note on `sizes`), and the remote-image fixture and runner under `.claude/skills/dev-build-astro/test/remote-image/`.

- `localWidths` is `[400, 800, 1200, imageWidth, imageWidth * 2]` filtered to at most the source width, deduplicated and sorted, with `imageWidth` the `width` prop or the source width. Adding the source width to that list changes only the srcset; `imageWidth`/`imageHeight` still drive the emitted `width`/`height` and `src`. Consumer: `test/remote-image/run.js` asserts the local image's `sizes` is `100vw` and its `width` attribute is `800`; those stay true. Open for the plan: whether the fixture's local image already uses a `width` prop below half its source, or a second local usage is added to the fixture page.
- `performance-checklist.md` is loaded by dev-build-astro phases image-prop-wiring, media-asset-integration, font-setup, build-verify, post-build-gate and whole-skill-default (`.claude/hooks/tests/context-loading-coverage.md`). Context-delivery recordings under `.claude/hooks/tests/fixtures/context-delivery/recordings/` contain reads of this file. Open for the plan: confirm those tests assert which libraries are delivered, not this file's text; if any test pins its content, that is a model-facing input change to stop on, not to hand-patch.
- `test/remote-image/run.js` reads the checklist's "For remote images" section; the rule must not move or rename that section.
- Kit copies in consumer sites are not updated by this leaf.
