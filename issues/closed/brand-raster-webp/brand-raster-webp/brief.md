# Brief: brand-raster-webp

## What

`.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` encodes every single-frame PNG, JPEG or TIFF brand-lane file that is not a chrome/SEO asset (logo, favicon, og image) and not the design-system-declared logo to WebP, using the same encode settings as `_shared/scripts/photo-intake-optimizer.ts`. The map plans the `.webp` URL, so built pages and CSS reference the encoded file. Logos, favicons, og images, SVG, non-raster files and animated or multipage rasters keep their original bytes.

## Why

Tamdoma/tamdoma-framework#375: a 1,071,582-byte opaque PNG texture shipped raw to every page as a CSS background, about 30 times the weight of everything else on the page, giving about 10.5 s mobile LCP. It encodes to about 20 KB as WebP quality 80. Files under the mockup bundle's `assets/` outside `assets/photos/` (`_shared/scripts/mockup-bundle.ts:383-389`) and `.spec/shared/business/brand/assets/` members (`site-media-publisher.ts:458-475`) both publish original bytes under `public/media/brand/` today, while only the photo pool is converted.

## Done-criteria

1. `site-media-publisher.ts map` plans a `media/brand/<stem>.webp` URL for a single-frame PNG, JPEG or TIFF texture that is not a chrome/SEO name and not the declared logo, from both the bundle `assets/` lane and the `.spec/shared/business/brand/assets/` lane.
2. `publish` writes that URL as a WebP produced with the photo optimizer's encode settings, with the source's pixel dimensions and fewer bytes than the source PNG for an opaque 1732x405 texture.
3. Files whose basename matches the chrome/SEO pattern, the design-system-declared logo, SVG and other non-raster files, and animated or multipage rasters plan and publish with their original bytes and extension, exactly as before.
4. With the committed map, `check` passes when src CSS references the planned `.webp` URL and fails `SITE_MEDIA_URL_UNPROVEN` when it references the source `.png` URL.
5. A brand-lane source whose bytes do not match its recorded hash still fails `SITE_MEDIA_DERIVATIVE_MISSING` and nothing is encoded or written for it.
6. Two brand-lane files that would publish to the same `.webp` URL make `map` fail with an error naming both sources, never overwriting one with the other.
7. The photo optimizer's output for the photo pool is unchanged: same derivatives, hashes and `photo-map.json` for the same sources.
