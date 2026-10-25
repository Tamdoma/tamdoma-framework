# Brief: cover-image-sizes

## What

The dev-build-astro image guidance teaches `sizes` for an `object-fit: cover` image from its painted width, and the kit's OptimizedImage template always offers the source's own width as a local srcset candidate, so a cover image in a tall cell downloads a source wide enough for the width it paints.

## Why

dev-build-astro's `sizes` guidance uses container width only, so an object-cover landscape photo in a tall cell downloads a file about 3x too small and renders blurry (Tamdoma/tamdoma-framework#386). Even a correct `sizes` under-fetches when the template, given a `width` prop below half the source width, never offers the full source.

## Done-criteria

1. `.claude/skills/dev-build-astro/libraries/performance-checklist.md`, section "OptimizedImage Component (Recommended)", states the painted-width rule for `object-fit: cover` images with a worked tall-cell example: `sizes` is the painted CSS width per breakpoint, `max(box width, box height x image width / image height)`, from the real layout constraint and the active source's aspect, never multiplied by device pixel ratio, contained images keeping box width, and capped in effect by the 1920 px intake derivative. The "Quick Wins Checklist / Images" `sizes` item and the `sizes` usage note in `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro` point to that section by name and state no rule of their own.
2. A local image rendered through the kit's OptimizedImage template with a `width` prop below half its source width emits a srcset that includes a candidate at the source's own width; existing candidates and the remote-image behavior are unchanged.
