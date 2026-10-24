# Design: brand-raster-webp

## Binding decisions, verbatim

From `issues/chart/website-speed/forks/asset-weight.md`, A's pick under autopilot (2026-10-23): O2, the publisher encodes by purpose.

Reason: one change at the one funnel both raw lanes pass through, reusing the existing encode instead of a second recipe. It fixes the cause (raw bytes published) rather than adding a gate that only reports it. Weight that survives encoding is the Lighthouse floor's job, so no byte budget gate is added.

Foreclosed: O1 ban raster formats at a gate (adds a manual step to every build with a client texture); O3 a second brand pool and map in the photo optimizer (a second pool for files the publisher already handles).

- D1. The encode lives once: `photo-intake-optimizer.ts` exports its WebP encode settings as a function, and the publisher calls that function. No second quality or alpha setting exists.
- D2. Encoded: brand-lane items (bundle `assets/` outside `assets/photos/`, and `.spec/shared/business/brand/assets/` members) with extension png, jpg, jpeg, tif or tiff, single frame. Kept as original bytes: basenames matching `CHROME_SEO_NAME` (logo, favicon, og), the design-system-declared logo, SVG and every non-raster file, and animated or multipage rasters.
- D3. The map plans the encoded item's URL with a `.webp` extension at `map` time, so src references are written against the encoded URL and `check` keeps proving them.
- D4. The derivative's identity and provenance stay the publisher's: the source hash is still verified before encoding, and the map records the published derivative's hash.
- D5. No byte budget or format gate is added; the measured floor owns remaining weight.

Exclusions: the Lighthouse gate (leaf `lighthouse-floor-gate`) and PageSpeed ranking (leaf `pagespeed-rank-preflight`) do not belong here. The photo pool's own recipe and `RECIPE_VERSION` do not change. EmDash uploads (#264) and the satellite renderer (#371) are other surfaces.

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation for this leaf: the publisher and optimizer are deterministic Bun scripts, so each criterion is proven by running the real `map`, `publish` and `check` commands, or the optimizer, on temporary spec and project folders inside the existing dev-build-astro and `_shared` `bun:test` suites, using the installed `sharp` to generate fixture images in the test's temporary directory. Criterion 1 and 2 show red on the base before the change. Criterion 7 is the guard that the shared-encode extraction changed nothing for photos; it reads the optimizer's real output rather than a copied list. No model or outside stage is involved.

## Leaf architecture

Owned surfaces:

- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts`: export the encode (`sharp(...).webp({ quality: 80, alphaQuality: 100 })` and its frame checks) as one function `runPhotoIntake` keeps calling.
- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts`: in the brand branches of the reference-set build (bundle non-photo files, about `:380-387`, and the brand-assets lane, about `:458-475`) classify each item by D2; for encoded items plan `media/brand/<stem>.webp` and, at publish, write the encoded bytes after the existing source-hash verification; record the derivative's hash in the map.
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-publish.md` and `site-media-map.md`: state the encode rule where the brand destination layout is described.
- Tests in the dev-build-astro and `_shared` suites that already cover the publisher and optimizer.

State the change alters and its consumers:

- Planned brand URLs in `public/site-media-map.json`: read by `prep/shared-data-prepass.md` for `logo.src` and `favicon` (unchanged, since logos and favicons are kept) and by build phases writing src references; `check` (`site-media-publisher.ts` check command) proves src literals against the map.
- Publish's stale-map check (`SITE_MEDIA_MAP_STALE` when the committed map differs from a recompute): Open for the plan: the recompute must stay deterministic, so the planned URL and recorded hash for an encoded item must not depend on non-deterministic encoder output; confirm sharp's WebP output is byte-stable for the same input and settings, or record the source hash and settings instead of the derivative hash in the plan step.
- Mockup bundle provenance (`mockup-bundle.ts` kind `asset` entries): unchanged; the publisher still verifies bundle bytes against provenance before encoding.

Open for the plan: how animated or multipage detection is shared with the optimizer's existing checks (`photo-intake-optimizer.ts:239`, `:243`) so it is defined once.
