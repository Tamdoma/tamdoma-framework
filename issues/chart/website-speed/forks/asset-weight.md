# Asset weight

## Question

Q1. Ban formats for client assets, or optimize raster assets by purpose and let the measured gate catch weight?

## Findings

- Both maps pick optimize by purpose (K6-F2 O2). Share the encode logic while each surface keeps its ownership, derivative identity and provenance (B rebuttal B11). (A,B)
- The texture's route on the current release: files under the mockup bundle's `assets/` outside `assets/photos/` are staged with original bytes as kind `asset` (`_shared/scripts/mockup-bundle.ts:9-12`, `:383-389`) and the publisher maps them to `public/media/brand/<basename>` as kind `brand` (`dev-build-astro/scripts/site-media-publisher.ts:380-387`). The second raw lane is `.spec/shared/business/brand/assets/`, limited to chrome/SEO names and design-system-declared files (`site-media-publisher.ts:109`, `:458-475`). Both lanes feed the publisher's one `push` funnel. (A, better-than-training, inspected 2026-10-23)
- Chrome/SEO names are one regex, `CHROME_SEO_NAME = /^(?:logo|favicon|og(?:-image)?)[\w.-]*\.[a-z0-9]+$/i` (`site-media-publisher.ts:232`); the declared logo path comes from design-system frontmatter (`:240-270`). (A)
- The photo optimizer's encode is `sharp(...).webp({ quality: 80, alphaQuality: 100 })` inside `runPhotoIntake` (`_shared/scripts/photo-intake-optimizer.ts:256-260`); logos keep original bytes there too (`:81`, `:204`). It refuses animated and multipage sources (`:239`, `:243`). (A)
- The publisher's `map` command plans URLs before the build writes CSS and components, and `check` fails any local URL literal in src css/astro/js/ts that is absent from the committed map (`site-media-publisher.ts:9-19`). A planned `.webp` URL therefore reaches CSS `url()` through the map. (A)
- #375 measured the texture at 1,071,582 bytes as PNG and about 20 KB as WebP quality 80 with sharp 0.35.4. (operator-tier report text in INTAKE.md)
- Outside sources: none searched. The question is this repository's media routing; inspected code is the strongest tier.

Options:

- O1. Ban raster formats for client assets at a gate. Every client texture then fails a build and someone converts it by hand.
- O2. The publisher encodes every single-frame raster brand-lane file (png, jpg, jpeg, tif, tiff) that is neither a chrome/SEO name nor the declared logo to WebP with the optimizer's shared encode, planning a `.webp` URL in the map. The measured Lighthouse floor (measurement-home) catches any weight that remains.
- O3. Extend the photo intake optimizer to a brand pool with its own derivative map. Two pools and two maps for the same lane the publisher already funnels.

## Taken

A's pick (autopilot, 2026-10-23): O2.

Reason: one change at the one funnel both raw lanes pass through, reusing the existing encode instead of a second recipe. It fixes the cause (raw bytes published) rather than adding a gate that only reports it. Weight that survives encoding is the Lighthouse floor's job, so no byte budget gate is added.

Rejected: O1 adds a manual step to every build with a client texture. O3 adds a second pool and map for files the publisher already handles.

Binding decisions:

- D1. The encode lives once: `photo-intake-optimizer.ts` exports its WebP encode settings as a function, and the publisher calls that function. No second quality or alpha setting exists.
- D2. Encoded: brand-lane items (bundle `assets/` outside `assets/photos/`, and `.spec/shared/business/brand/assets/` members) with extension png, jpg, jpeg, tif or tiff, single frame. Kept as original bytes: basenames matching `CHROME_SEO_NAME` (logo, favicon, og), the design-system-declared logo, SVG and every non-raster file, and animated or multipage rasters.
- D3. The map plans the encoded item's URL with a `.webp` extension at `map` time, so src references are written against the encoded URL and `check` keeps proving them.
- D4. The derivative's identity and provenance stay the publisher's: the source hash is still verified before encoding, and the map records the published derivative's hash.
- D5. No byte budget or format gate is added; the measured floor owns remaining weight.

Consultant dissent: none (single slot; B dropped 2026-10-23).
