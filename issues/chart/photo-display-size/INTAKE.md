# Intake: photo-display-size

## Scope

Destination: a client photo far below its display size is caught before production with a request for the original, and an `object-cover` image in a tall cell downloads a source wide enough for its painted width. Proposed grouping: one chart for #385 and #386 (shared opening map, A's autopilot pick, C dissents). Sibling charts from the same handed list: satellite-binding-seed (#384), satellite-render-defects (#382, #383), satellite-scrim-rule (#381).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#385
- GitHub: Tamdoma/tamdoma-framework#386
- Operator: door pane wA:pMT, 2026-10-24 (autopilot switch-on)

## Source: operator 2026-10-24 autopilot switch-on

Door question before it: "Should I start a pass on #381–#386 with B and C?"

Do it on autopilot unti everything's charted out, please. Continue using the consultants.

## Source: Tamdoma/tamdoma-framework#385

# Client photos far below display size reach production with no warning: photo intake has no minimum-resolution check and does not ask for originals

Source: Tamdoma/tamdoma-framework#385
URL: https://github.com/Tamdoma/tamdoma-framework/issues/385

Origin repo: MDConsultingNY/archival-aesthetics

Unverified intake.

## Observation

On the archival-aesthetics site (local-business-website, Astro), client photos visibly blurred on retina screens. The photos committed under `.spec/shared/business/media/photos/` and `website/` were already-shrunken derivatives: concern crops at 605x554, service cards at JPEG quality 50, service heroes at 1920px quality 55. The project's `.spec/shared/business/media/photos/README.md` states the originals "live outside the repo" on a colleague's machine and that the files in the repo are derivatives (long edge 1800px, q82). Nothing in the framework flagged that sources were smaller than the slots they fill. Replacing them with the client's full-size originals (up to ~4000px) fixed the blur.

## Location

Photo intake: `.claude/skills/_shared/scripts/photo-intake-optimizer.ts`, `.claude/hooks/validation/validate-photo-intake.ts` (info-gathering approval gate). Business media folder `.spec/shared/business/media/photos/`.

## Reproduction

1. Put a downscaled photo (e.g. 605x554) in `.spec/shared/business/media/photos/`.
2. Run intake and the build, and place it in a full-width or tall `object-cover` slot.
3. No warning at intake, approval or build. The image ships soft.

Frequency: every time a source is smaller than its rendered size × device pixel ratio.

## Expected behavior

Not provided by reporter. Implied: the operator is told when a supplied photo is too small for its intended use, or is asked for full-resolution originals.

## Urgency

Visible quality defect on live client sites, noticed by the client. Workaround: get the originals manually and replace the derivatives.

## Suspected cause

Suspected (agent): intake checks format and freshness only. `photo-intake-optimizer.ts` filters by extension and resizes with `.resize({ width: 1920, withoutEnlargement: true })` (line ~276) and WebP quality 80 (line ~150), but reads no minimum width or height. `validate-photo-intake.ts` refuses missing, stale, failed or unsupported results only. So an undersized source passes every gate. Contributing: the 1920px width cap means even a correct original becomes at most 1920 wide, below what a full-width hero needs on a 2x screen at desktop widths.
Whose view: agent, from the reporter's blur report.
Files read: `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` (header, resize step), `.claude/hooks/validation/validate-photo-intake.ts` (header), `.claude/skills/admin-add-business-records/SKILL.md` (text records only, no media handling), project `.spec/shared/business/media/photos/README.md`. These are the vendored copies in the consumer repo, not the destination source.
Not inspected: whether the intake optimizer ran on this project. `.spec/shared/business/media/web/` does not exist here, so the site likely predates it, and the derivatives were made by hand. Not inspected: `site-media-publisher` sizing.
Related reports: Tamdoma/tamdoma-framework#375 (image byte weight in dist, a different check). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-10-21 (limit 30), "photo intake resolution" (limit 10), "photo-intake-optimizer 1920" (limit 10).

## Source: Tamdoma/tamdoma-framework#386

# dev-build-astro sizes guidance uses container width only, so object-cover images in tall cells download ~3x too small and render blurry

Source: Tamdoma/tamdoma-framework#386
URL: https://github.com/Tamdoma/tamdoma-framework/issues/386

Origin repo: MDConsultingNY/archival-aesthetics

Unverified intake.

## Observation

On the archival-aesthetics homepage, the collection cards (four tall cells, `min-h-[clamp(680px,52vw,900px)]`, landscape photos with `object-cover`) were blurry. The `<Picture>` `sizes` was set to the cell width (~335px at a 1430px viewport). Because `object-cover` fills a tall cell, a landscape photo actually renders at cell height × aspect ratio, about 1100px wide. At DPR 2 the browser picked the 768w file and showed it at about 0.34 image pixels per screen pixel. After `sizes` was changed to `max(<cell width>, calc(<cell min-height> * <aspect>))`, the browser loads the 1920w file at 0.86–1.18.

## Location

`.claude/skills/dev-build-astro/libraries/performance-checklist.md` (examples at lines 53, 60, 127, 237, 329 and checklist item at 668), consumed by dev-build-astro when wiring `<Image>`/`<Picture>`. The defect surfaced in project component `website/src/components/blocks/BlockCollectionCard.astro`.

## Reproduction

1. Render a landscape image with `object-cover` inside a cell taller than it is wide.
2. Set `sizes` to the cell's width, as the checklist examples do.
3. View on a 2x screen. The browser fetches a srcset candidate several times narrower than the rendered width.

Frequency: every object-cover image whose rendered aspect differs strongly from the source aspect.

## Expected behavior

Not provided by reporter. Implied: `sizes` matches the width the image actually paints at, including object-cover overflow.

## Urgency

Visible blur on the most prominent homepage section of a live client site. Workaround: hand-written `sizes` per component, as done in archival-aesthetics commit 8b3e1bc2e.

## Suspected cause

Suspected (agent): the checklist only teaches viewport/container-based `sizes` (`100vw`, `(max-width: 768px) 100vw, 50vw`) and its checklist only says "Provide `sizes`". It never mentions that object-cover in a cell of a different aspect makes the painted width exceed the container. A build or SEO pass that follows it sets `sizes` to the box width and under-fetches. In this project, the `sizes` value was written during a technical SEO pass (commit d66114862) that moved images from `public/` plain `<img>` to `src/assets` `<Picture>`.
Whose view: agent, from the reporter's blur report and a browser measurement.
Files read: `.claude/skills/dev-build-astro/libraries/performance-checklist.md` (lines 40–70 and grep for sizes/object-cover/object-fit across dev-build-astro libraries and SKILL.md, no object-cover guidance found). This is the vendored copy in the consumer repo, not the destination source.
Not inspected: whether test-audit-technical-seo or other skills carry their own `sizes` guidance.
Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-10-21 (limit 30), "sizes object-cover" (limit 10).

## Agent findings

Shared opening map: ../satellite-binding-seed/slots/map-merged.md, sections "#385 photo size", "#386 sizes guidance" and "Split and order". Rebuttals: ../satellite-binding-seed/slots/map-rebuttal-B.md, ../satellite-binding-seed/slots/map-rebuttal-C.md.
