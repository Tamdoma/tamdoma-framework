# Design: responsive-photos

## Binding decisions, verbatim

### Review render (issues/chart/satellite-review-render/forks/review-render.md, `## Taken`; A's autopilot picks, not operator words)

**Q3 (A's pick).** 640/1024 WebP derivatives for every placed photo (no upscaling, small sources keep the source only); photoImg emits srcset, `sizes="100vw"` and `fetchpriority="high"` on eager photos, `sizes="auto, 100vw"` on lazy ones. Ships as renderer 1.12.1 (RENDERER_VERSION bump plus a new frozen bundle); 1.12.0 and older bundles untouched (B-frozen, B-built), so existing networks get it only through an operator-named redesign or upgrade. Section backgrounds unchanged and out of scope. No hub thumbnails, no photo bindings, no change to the legacy #417 design-slot path. Reason: one emitter covers every package image. Rejected: patching only the reported hero, lowering the floor, converting section backgrounds (changes package markup), re-freezing 1.12.0 (rewrites a bundle consumers built with). Dissent: none standing.

### Locks carried

- issues/closed/satellite-generated-design/renderer-package-cutover/design.md B-frozen: frozen renderers stay, usable only to rebuild already-built sites. B-built: built networks stay on their pinned renderer until the operator names one for redesign.
- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: decisions Q1 and Q2 (owned by package-chrome-measure and package-layout-repair).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: proof renders a fixture package site with real decodable large and small images (not header-only stubs, which only exercise the decode fallback) and reads the dist HTML and the candidate files' pixel widths. Criterion 3 uses the existing freeze and pinned-rebuild tests. No browser run: the `srcset`/`sizes` selection itself is the browser's. No Lighthouse score claim.

## Leaf architecture

Owned: `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (copyPhotosToAssets, HERO_SRCSET_WIDTHS renamed for every placement), `.claude/skills/dev-render-satellite/scripts/render-page.ts` (photoImg), `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (RENDERER_VERSION 1.12.1), the new `.claude/skills/dev-render-satellite/renderers/1.12.1/` bundle written by `freeze-renderer.ts`, their tests.

- Consumers of `PlacedPhoto.srcset`: photoImg (package hero figures and inline figures via heroFigures and bodyWithPhotos). Section backgrounds in bodyWithPhotos read `href` only and stay unchanged.
- Renderer target for new and redesigned sites: design-prep's `renderer-upgrade.json` writer today sets `to_version: PACKAGE_MIN_RENDERER` (1.12.0), which resolveRendererVersion takes first. Owner: leaf satellite-design-lane/renderer-target-chrome (its done-criteria 1-3: admitted sites below the floor are listed at RENDERER_VERSION, never-built sites are not listed and so resolve to RENDERER_VERSION). This leaf does not touch design-prep, and its criterion 3 is proven at resolveRendererVersion and the render, not through design-prep (A,B).
- PACKAGE_MIN_RENDERER and DESIGN_MIN_RENDERER stay 1.12.0. Open for the plan: every place that lists renderer versions or expects RENDERER_VERSION's bundle (freeze tests, renderer-upgrade checks, recorded expectations), found by search, so 1.12.1 is registered once.
- A decode failure on a derivative keeps today's source-only output with its warning.
- Excluded: section backgrounds, hub thumbnails, photo bindings, frozen bundle edits, the legacy homepage-design path.
