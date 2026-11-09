# Brief: social-preview-card

## What

The dev-build-astro site-media-publish phase runs a new sharp script that writes `public/og-image.jpg`: a 1200x630 JPEG showing the site name in the design system's `brand.onAccent` color on `brand.accent`. The kit layout (`kit/pattern-layout-template.astro`) already defaults to that path and makes it absolute; it is not changed. A shared social-image checker in `scripts/verify-sitemap.js`, called from the static `verifyDist` branch inside the existing blocking `sitemap-shape` gate, fails any built page except 404 whose `og:image` or `twitter:image` is missing, duplicated, empty, relative, remote, different from the other tag, missing on disk, or whose bytes are not a JPEG or PNG of at least 1200x630 and at most 8 MB. Each finding names the page, tag, URL, failed property and fix.

EmDash sites emit the same default social card and are checked by the same gate. `kit/emdash/pattern-emdash-layout.astro` emits `og:image` and `twitter:image` on every page, using the default card `/og-image.jpg` when `seo.ogImage` is null and making any image URL absolute against the approved static origin that conversion pins. `dev-build-emdash/scripts/crawl-compare.ts` fetches each distinct same-site social image from the crawled runtime into `dist-emdash` at its path, failing on a non-image or unsuccessful response. `verifyEmdashDist` calls the same shared social-image checker, with URL identity taken from the approved static origin, never from the crawl's transport origin.

## Why

Tamdoma/tamdoma-framework#570: a storefront built with dev-build-astro shipped 50 pages with no social preview image and 327 with relative `.webp`/`.svg` paths, and no gate noticed. The kit layout defaults to `/og-image.jpg`, but no phase produces that file. The verifier passes missing tags, a relative WebP, an absolute missing JPG and mismatched tags today (measured 2026-11-08 on `scripts/fixtures/sitemap/pass`).

The EmDash layout emits social tags only when `seo.ogImage` is set, and converted static routes set it to null (`dev-build-emdash/scripts/lib/route-families.ts` rewriteStaticRoute), so EmDash pages ship with no social preview; they are server-rendered, so a check needs the bytes the runtime actually serves, and crawl-compare saves no social-image bytes today and records the crawl transport origin (often localhost) as its site.

## Done-criteria

1. With a fixture project's design tokens and site name, the publish phase's card script writes `public/og-image.jpg` as a 1200x630 JPEG under 300 KB showing the site name; for an accented Latin name (for example "Café Ñandú & Co.") the report records the JPEG path as the evidence it renders correctly.
2. The card script stops with an error naming the missing input when the site name, `brand.accent` or `brand.onAccent` is absent, and writes no card.
3. Rerunning the card script after a token color change replaces the card, and leaves every other file under `public/` unchanged.
4. `verify-sitemap.js` on a static build fails, naming page, tag, URL and fix, for each of: missing tag, empty tag, duplicated tag, relative URL, protocol-relative URL, og/twitter mismatch between two valid 1200x630 images, another host, a URL with no file in dist, a `.jpg` file holding WebP bytes, an SVG, an image under 1200x630, and a file over 8 MB; it fails a noindex page with a missing tag too.
5. The same check passes the generated default card, a page-specific 1200x630 PNG, and a page under a non-root base, and leaves 404.html unchecked.
6. The existing `verify-sitemap.js` passing fixtures still pass, now carrying real social tags.
7. On a filled EmDash project whose `public/og-image.jpg` was written by the card script, crawled locally, every crawled page except 404 carries one `og:image` and one identical `twitter:image` with the absolute production-origin URL, the default card on routes whose `seo.ogImage` is null (adapted static, entry, home and offer routes), and `dist-emdash` holds the card's bytes as served by the local runtime.
8. That crawl, with production-host requests disabled, completes from the local server and `sitemap-shape` (EmDash branch) passes it.
9. `sitemap-shape` on the EmDash branch fails, naming page, tag, URL and fix, when a page's social tag is missing, relative, mismatched or on another host, or when the captured image bytes are missing or not a JPEG/PNG of at least 1200x630, in an otherwise valid dist-emdash.
10. crawl-compare exits non-zero naming the URL when the runtime answers a social-image fetch with a non-success status or HTML instead of image bytes.
