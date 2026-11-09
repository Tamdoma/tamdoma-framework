# social-card — slot A notes (2026-11-08)

Note: A's view below was formed from A's own research before reading B's return; the font measurement was run after and is marked.

## Pick

- Producer: the site-media publisher lane produces the default card with sharp and records it in `site-media-map.json` as `og_image_url` (beside `favicon_url`); the kit layout's `ogImage` default reads that value instead of the literal `/og-image.jpg`. Card: the declared logo on the brand color, 1200x630 JPEG, no text (no font dependency).
- Gate: `scripts/verify-sitemap.js` checkHeadTags, which already owns canonical/og:url/twitter:url on indexable routes: add og:image and twitter:image (one each, absolute, equal, same-site file in dist, PNG/JPG). Remote Shopify CDN JPG undecided.
- Split: producer + gate in one leaf for static Astro (the gate alone would fail every kit build); EmDash coverage as its own leaf blocked by it.

## Rejected

- Paid generation or a photo crop (signpost 3a; a first photo is not a site identity).
- A new gate id (sitemap-shape already reads the head).
- Gate only (kit default path stays empty).

## Evidence

- better-than-training · `kit/pattern-layout-template.astro` Props/defaults: `ogImage = '/og-image.jpg'`, `new URL(ogImage, Astro.site)`; no producer for that file (grep of .claude/skills), 2026-11-08.
- better-than-training · `kit/emdash/pattern-emdash-layout.astro` head: both tags only when `seo.ogImage`; `dev-build-emdash/scripts/lib/route-families.ts` writes `ogImage: null`, 2026-11-08.
- better-than-training · `scripts/verify-sitemap.js` HEAD_TAGS/checkHeadTags; `verifyEmdashDist` is separate and checks no head tags, 2026-11-08.
- better-than-training · `scripts/site-media-publisher.ts` favicon_url producer, encodeBrandRaster keeps og-named brand files; `declaredBrandRefs` allows a TEXT_LOGO (no logo image), 2026-11-08.
- better-than-training · `design-create-design-system/kit/pattern-tokens-template.yaml` semantic.colors.<mode>.brand.accent / onAccent, 2026-11-08.
- measured (after reading B) · sharp 0.35.4 in this repo: SVG rect+text → 1200x630 JPEG 17,393 bytes in 15 ms; `text` input with `fontfile` set to a Fontsource `.woff2` or `.woff` and the family name gives byte-identical output to plain `sans bold 64`, so the provisioned web font is NOT used; text renders in the system default sans. Probe files in the repo root, removed (`ls .probe*` = 0).

## Pitfalls

- Text-logo brands have no logo image: my logo-only card would halt them. (Found after B; see merged.)
- Brand font silently replaced by system sans: measured; removes "provisioned font" from any contract.
- Page override webp/relative: gate fails with page, tag, URL, fix.
- EmDash pages are server-rendered: a dist file check needs captured bytes (B R9).
