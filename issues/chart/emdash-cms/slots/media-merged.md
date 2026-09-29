This round settles which images move into EmDash, how they're served fast, and how large sites move their media. Paths under the EmDash clone (`packages/core/src/`, `packages/cloudflare/src/`, `docs/`) or `.claude/skills/dev-build-astro/`, read 2026-09-29.

### 1 · Which images move into EmDash, and which stay site files?

Today every image is a site file. Some go through Sharp at build, and others are copied as-is into `public/images/` (kit/pattern-astro-config-template.mjs:123-126, kit/pattern-optimized-image-template.astro:24-75, subroutines/phases/media-asset-integration.md:108-121, B). Logo and favicon were locked as native settings (content-model 2a), which store them as media (guides/site-settings.mdx:14,75-79). Kit logos are SVG by default (image-prop-wiring.md:100). EmDash serves any SVG from media as a download, never inline, even when uploads allow it (media-library.mdx:63, media/image-endpoint.ts:59-70), so an SVG logo in the Logo setting can't show on a page (C).

Research: better-than-training · sources above, themes/seed-files.mdx:450-469 (`$media` downloads from a URL, bytes unchanged), components/EmDashImage.astro:49-50,235 (per-use alt override, B), subroutines/phases/image-prop-wiring.md:133 (the kit requires non-empty alt, B), media-library.mdx:63 and media/image-endpoint.ts:59-65 (SVG is blocked from default uploads and served as a download, B) · both peers chose the same split. They split on alt text.

- **1a (recommended, A,B,C)** An image goes into EmDash only if it sits in a `src/data` field the mapping exports: hero, block and gallery images, and the OG image. Logo and favicon stay site files rendered by the kit header and head as today, and the Logo and Favicon settings stay empty. This revises content-model 2a: native settings keep site name, social and default SEO (C). Clients couldn't change the logo anyway (editor-access Q1). Icons, SVG backgrounds, patterns and anything only a component or CSS uses stay site files. Every block image gets its own alt text field next to it, prefilled from `src/data`, so clients can edit alt text and one image can carry different alt on different pages (B). The media library's own alt is filled too, as the picker default (C).
- **1b** Everything goes into EmDash. Decorative images become editable for no reason and load through the media route (B,C).
- **1c** Logo and favicon go into EmDash settings as the lock says. An SVG logo then doesn't render, so it needs a raster copy and loses sharpness (C).

Pitfalls:
- `$media` needs an HTTP URL, so the script serves the local images folder while seeding (C).
- The per-block alt field closes the "block images have no alt input" gap (GH #2943) that content-authority noted.

### 2 · How are CMS images served fast?

EmDash's `Image` component resizes through Cloudflare's `IMAGES` binding and emits a srcset of up to 8 widths (components/Image.astro:62-72,147-155, media/responsive.ts:13, C). Every image response is sent `max-age=0` (media/image-endpoint.ts:57, cloudflare/src/image-endpoint.ts:105-108, #3159), so browsers and the edge recheck every time (B,C). Cloudflare Images counts unique transformations per account per month: 5,000 free, then new ones fail with error 9422 on the free plan, or cost $0.50 per 1,000 on paid (deployment/cloudflare.mdx:205-230, developers.cloudflare.com/images/pricing, B,C).

- **2a (recommended, A,C)** EmDash's `Image` with the `IMAGES` binding, with width, height, `sizes`, hero priority and lazy loading below the fold. One rule in the kit middleware changes image cache headers to `public, max-age=3600` (configuration.mdx:168, C). A replaced image can show the old version for up to an hour, which the EmDash docs already allow for (media-library.mdx:147-153). Adding `stale-while-revalidate` would stretch that to about 25 hours, so it's left out (B).
- **2b (B)** The same serving, with a tagged image cache purged on replace, crop and delete instead of the one-hour rule. It's fresher, at the cost of more code touching EmDash's media routes.
- **2c** Pre-made sizes at conversion, or originals only. Pre-made sizes break replace and crop in the admin. Originals send full-size files to phones (B,C).

Pitfalls:
- Budget: about 150 images × 9 widths is about 1,350 transforms per site per month (C). The free plan's 5 cron triggers already cap a free account at 5 EmDash sites, and 5 such sites is about 6,750, over the 5,000 free limit. New uploads, replacements and odd sizes anyone can request all add to it, so a site count is not a reliable limit (B). What happens to images at the limit is a probe.
- Resized files won't match Sharp's output byte for byte. The comparison proves each original in EmDash has the same digest as its source file, then checks alt, rendered dimensions, crop and a size budget per image (B).

### 3 · Sites with a lot of images

The 50 MiB limit is per file, not per site (transfer/format/limits.ts:32-33, guides/site-transfer.mdx:82,518-524, B,C). The import uploads file by file and can resume.

- **3a (recommended, A,B,C)** No special path. The conversion fails any single image over 20 MB, the `IMAGES` binding's input limit, before seeding (B). A smaller source is approved and the comparison reruns. Nothing is silently recompressed.
- **3b** Raise `maxUploadSize`. That's only useful for video, which isn't in the first iteration.
- **3c** Copy files straight into R2. It skips the import receipt and its checks (C).

**Q1. Image-resizing budget:** turn on Cloudflare Images Paid (about $0.50 per 1,000 transforms over 5,000 per month) on every account that hosts EmDash sites, or stay free and watch the monthly count, knowing images can fail when it runs out?

External operations (probed before handoff): `IMAGES` and R2 bindings in the deploy profile, `$media` from the local image server, `site import` media, image header checks, a transform over the limit on a throwaway account (or the documented behavior), the Images plan per account (operator).

Reply `1a 2a 3a` and your Q1 answer, or a numbered free-text answer.

Challenge check
- 2a vs 2b: B wants a purge on replace. A,C accept up to an hour of staleness on a replaced image to avoid touching EmDash's media routes.
- Alt text: C would rely on the media library's alt. B's per-block field lets clients edit alt and keeps per-page alt. A,B,C agree on the field.
- Logo and favicon revise a lock (content-model 2a). The reason is a source fact: EmDash won't serve SVG inline.
- Rebuttals (`media-rebuttal-{B,C}.md`) corrected: stale window without `stale-while-revalidate` (B), not every image is Sharp-built (B), budget by real count, not site count (B), original digests plus rendition checks (B), logo and favicon as site files (C).
