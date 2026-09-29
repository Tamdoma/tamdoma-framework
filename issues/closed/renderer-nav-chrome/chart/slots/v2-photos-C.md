# v2-photos: C

Read 2026-09-28, framework main. Paths under `.claude/skills/` unless stated.

## 1. Options

O1. Renderer input slot. The operator drops files per site and page under `06-images/pages/<slug>/`, folders the bootstrap already seeds (`design-bootstrap-image-slots/scripts/seed-page-folders.mjs:8`), with alt text in one per-site photo manifest. Good: `06-images` is a build input, not an output, so photos survive every rebuild and update. `site-dist.ts:385` wipes `07-build/dist` on each render and `:345` reads `06-images` again. Bad: renderer, manifest and audit work, and the operator authors alt text.

O2. Add photos to the built site by hand. Bad: the next render deletes them (`:385`), the dist tree hash in the build record changes (`render-sites.ts:263,298`), audit and deploy see a different tree, and every update cycle repeats the hand work. Nothing survives.

O3. No photos in v2. Good: nothing to build, this is today. Bad: photo-less sites are one pattern across the network, and the operator has said photos are coming by hand.

Recommend O1 with empty slots as the default. O3 is O1 with nothing dropped, so the operator adds photos site by site without a code change.

## 2. Bootstrap and prompts

Under every option the descriptive prompts go. `build-image-model.mjs:58` writes `descriptive_prompt` per slot and `:69-79` composes it from archetype, subject and geography descriptors, and nothing reads it in v2. The bootstrap keeps the logo, background and OG card generators (`site-dist.ts:404-420`) and the manifest. Under O1 the manifest lists dropped photos too, so `checkImageSlotsAndExif` (`audit-core.ts:863-870`) checks each for presence and stripped EXIF with no new code. The staleness rule (`site-dist.ts:348-352`) then also compares the photo manifest's mtime.

## 3. The slot

Files: `06-images/pages/<slug>/<purpose>.<ext>` and `06-images/photos.json` with entries `{slug, slot, file, alt, decorative}`. `slot` is `hero` or `inline`. Alt: the operator writes it from the image's purpose in the page's context, and `decorative: true` gives an empty alt. Google's image guidance says alt should be useful and in context of the page and never keyword-filled, and filenames should describe the image (developers.google.com/search/docs/appearance/google-images, updated 2026-03-02, accessed 2026-09-28). An entry with a missing file or an empty alt on a non-decorative photo halts the render naming the slug and file.
Empty slot: the page renders as today with no placeholder and no empty element.
Positions: `hero` renders inside the hero module beside the title on `hero-split` and above it on the other variants (`render-page.ts:128-138`). `inline` renders after the first `h2` in the content module (`:157-165`) on article, topic_hub, provider_review and service pages only. Home takes `hero` only.
Formats and size: WebP or JPEG, longest side 1600px, under 300KB, EXIF stripped, copied to `/assets/<stem>.<hash>.<ext>` the way `copyHashedAsset` does for SVGs (`site-dist.ts:290-297`), with `width` and `height` attributes and `loading="lazy"` on inline slots.
Footprint: the audit adds one pair metric beside `pairwiseResults` (`audit-core.ts:1468-1476`): the set of photo content hashes per site, and any shared hash across two sites fails. The review's P1 already fails a page on `failed_requests` (`rendered-satellite-review.md:63`) and P2 compares hero composition across peers (`:76`), so a network where every site fills only `hero` reads as one pattern and the review names it.
