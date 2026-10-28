# Brief: responsive-photos

## What

`copyPhotosToAssets` makes the 640w and 1024w WebP candidates for every placed photo wider than each width, not only hero backgrounds. `photoImg`, the only package photo emitter (hero figures and inline figures), emits `srcset` with those candidates plus the source. Eager photos get `sizes="100vw"` and `fetchpriority="high"`, and lazy photos get `sizes="auto, 100vw"`. The change ships as renderer 1.12.1: `RENDERER_VERSION` is bumped and a new frozen bundle is written. 1.12.0 and older bundles stay untouched. Section backgrounds stay CSS backgrounds.

## Why

Large hero-image photos and other placements ship the full-size source with no `srcset`, so network-build halted `LIGHTHOUSE_FLOOR_FAILED` (#423, #417). On renderer 1.12.0 the hero-background derivatives are generated but no emitter uses them, so every package photo ships full size.

## Done-criteria

1. A renderer 1.12.1 package page with a 1600 px hero-image photo and a large inline photo emits each `<img>` with a `srcset` of 640w and 1024w WebP candidates plus the source, with the `sizes` and `fetchpriority` values as decided. The candidate files exist in dist at those pixel widths.
2. A placed photo narrower than 640 px emits only its source and is never upscaled.
3. A site with no upgrade intent and no build record resolves to and renders with 1.12.1, and sites pinned to 1.12.0 or older (by build record or upgrade intent) rebuild through their unchanged frozen bundles (A,B).
