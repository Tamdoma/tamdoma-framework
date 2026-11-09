# social-card — merged notes (A, B), 2026-11-08

Sources: social-card-A.md, social-card-B.md.

## Q1 Producer and card content

- **O-text-card (B, A after measurement)**: a sharp generator under dev-build-astro/scripts, run by the site-media-publish phase after bytes land, writes `public/og-image.jpg` (the path the kit layout already defaults to), 1200x630 JPEG under 300 KB: site name on the brand color. Works for every brand, text logos included. Kept outside the publisher's map ownership (B F15). Cost: text renders in the machine's default sans, not the brand font: A measured that sharp's `fontfile` with Fontsource woff2/woff is ignored (byte-identical to plain sans), so B's "provisioned font" is unproven and is cut.
- **O-logo-card (A)**: declared logo on brand color, recorded as map `og_image_url`. No font dependency. Cost: a TEXT_LOGO brand has no logo image (publisher `declaredBrandRefs`), so it must halt or branch; extends the map schema (B F15 coupling).
- Rejected (A,B): paid generation, first-photo crop, gate only, producer only.
- Colors (A): `semantic.colors.<mode>.brand.accent` background, `brand.onAccent` text, a pair the design system already contrast-checks.

## Q2 Gate

- (A,B) owner `scripts/verify-sitemap.js`, existing blocking `sitemap-shape` gate, no new id.
- (B) every HTML page except 404 (noindex included): exactly one non-empty og:image and twitter:image, absolute http(s), identical; same-site only (allowed remote set empty); resolved through the build-origin site/base to a real file; bytes decoded with sharp: JPEG or PNG, width >= 1200, height >= 630, at most 8 MB (library seo-structured-data.md "OpenGraph Images"); decode cached per URL; failure names page, tag, URL, property, fix. (A) agreed on owner and URL rules; A had remote Shopify undecided and indexable-only scope; A accepts B on both.
- (B F12) measured: the real verifier passes missing tags, relative webp, absolute missing JPG and mismatched tags today.

## Q3 EmDash and split

- (A,B) EmDash layout uses the same default when `seo.ogImage` is null and makes overrides absolute against the pinned static origin; crawl-compare fetches each distinct same-site social image from the crawled runtime into dist-emdash; `verifyEmdashDist` calls the shared checker (B D7, R9, R10).
- (B) one leaf for all of #570. (A) two leaves: static (generator, kit layout, shared checker in the static branch) then EmDash (layout, crawl capture, EmDash branch call), blocked-by static because it consumes the shared checker and the generated card.
- (A,B) no dependency on the raster-rule leaf.

## Pitfalls

- (B R8) extension hides wrong bytes: decode bytes.
- (B R9) EmDash source file exists but runtime serves HTML/404: check captured bytes.
- (B R10) local crawl must not fetch production: production URL identity, local transport.
- (B R11) stale card after brand change: regenerated each publish run.
- (B R12, A measured) font: system sans only; escape text before SVG composition; long and non-ASCII names wrap or scale inside the card.
- (B R13) wire both CLI branches; update existing passing fixtures with real social tags.

## Where slots differ

1. Logo card (A, first view) vs text card (B); A moved to text after the TEXT_LOGO finding; B's provisioned-font claim is cut by A's measurement.
2. One leaf (B) vs static then EmDash leaves (A).
