# social-card

## Question

Which step produces the default social card, and which dist gate checks og:image and twitter:image (#570)?

### Carries

- Signposts: forks/signposts.md (A's picks).
- Opening map: issues/chart/ended-child-launches/slots/map-merged.md, section astro-output-gates.

## Findings

Merged A/B notes: slots/social-card-merged.md (notes slots/social-card-A.md, slots/social-card-B.md; rebuttal slots/social-card-rebuttal-B.md; final-shape check slots/social-card-final-check-B.md: none).

- better-than-training · `kit/pattern-layout-template.astro`: default `/og-image.jpg`, absolute via `new URL`; no producer of that file in .claude/skills (A,B), 2026-11-08.
- better-than-training · `kit/emdash/pattern-emdash-layout.astro` emits both tags only when `seo.ogImage`; `dev-build-emdash/scripts/lib/route-families.ts` rewriteStaticRoute writes `ogImage: null` (A,B).
- better-than-training · `scripts/verify-sitemap.js` HEAD_TAGS/checkHeadTags cover canonical, og:url, twitter:url on indexable routes; `verifyEmdashDist` checks no head tags (A,B).
- measured (B F12, 2026-11-08) · real verifier CLI on four temp copies of `scripts/fixtures/sitemap/pass`: exit 0 `sitemap-shape: ok` with missing image tags, relative `/images/card.webp`, absolute missing JPG, mismatched og/twitter. Temp copies removed.
- measured (A, 2026-11-08) · sharp 0.35.4 (vips 8.18.6, pango 1.58.2) run from the repo: SVG rect+text → 1200x630 JPEG 17,393 bytes, 15 ms; `text` input with `fontfile` = Fontsource `.woff2` or `.woff` plus family name gives byte-identical output to plain `sans bold 64` (font not used). Probe files removed. Limits: proves local render and that web fonts are ignored; not glyph coverage for non-Latin scripts. (A run from the scratchpad hung on bun auto-install of sharp outside the repo; not a sharp defect.)
- better-than-training · `libraries/seo-structured-data.md` "OpenGraph Images": 1200x630 minimum, JPG/PNG, max 8 MB, < 300 KB recommended (B F10).
- better-than-training · `dev-build-emdash/scripts/crawl-compare.ts` main records transport origin as site; `scripts/lib/convert-shared.ts` readBuildOrigin and `scripts/lib/offer-routes.ts` pinSiteUrl pin SEO URLs to the approved static origin (B F13).
- better-than-training · `scripts/site-media-publisher.ts` declaredBrandRefs allows a TEXT_LOGO (no logo image) (A).

## Taken

A's pick under autopilot (not operator words), 2026-11-08: **1a 2a 3a**. Decided by signposts 1a (named owner enforces), 2a (smallest change that removes the failure), 3a (no paid calls) and 6a (halt with named fix, no waiver).

Binding decisions:

- D5 Producer: a sharp generator under `.claude/skills/dev-build-astro/scripts/`, invoked by `subroutines/phases/site-media-publish.md` after media bytes land, writes `public/og-image.jpg`: 1200x630 JPEG, targeting under 300 KB, showing the escaped site name in `semantic.colors.<mode>.brand.onAccent` on `brand.accent` from the design system tokens, in the system default sans. A missing site name or color halts naming the input. Outside the publisher's map ownership; one sitewide default (offer runs do not write an offer card); regenerated every run. The promise covers Latin-script site names; non-Latin scripts are a stated limit; no font subsystem.
- D6 Kit layout: `kit/pattern-layout-template.astro` keeps `/og-image.jpg` as the default, includes the configured base exactly once, and makes the URL absolute against the site origin; page overrides stay explicit.
- D7 Gate: one shared social-image checker in `scripts/verify-sitemap.js`, called from `verifyDist` (leaf 1) and `verifyEmdashDist` (leaf 2), inside the existing blocking `sitemap-shape` gate: every HTML page except 404, noindex included, carries exactly one non-empty `og:image` and `twitter:image`, absolute http(s), identical, same-site only (no remote), resolved to a real file; bytes decoded with sharp as JPEG or PNG, width >= 1200, height >= 630, at most 8 MB; decode cached per URL; each finding names page, tag, URL, property and fix; no waiver. Astro URL identity: dist `.build-origin.json` (the record already used for og:url). Existing passing fixtures get real social tags.
- D8 EmDash: `kit/emdash/pattern-emdash-layout.astro` uses the same default when `seo.ogImage` is null and makes overrides absolute; `dev-build-emdash/scripts/crawl-compare.ts` fetches each distinct same-site social image from the crawled runtime into dist-emdash, requiring a successful image response; URL identity from the approved static origin conversion pins (convert-shared readBuildOrigin / offer-routes pinSiteUrl), the crawl origin being transport only; production-host tags are tested through a localhost crawl with production requests disabled.
- D9 Split: leaf 1 static (D5, D6, D7 static branch); leaf 2 EmDash (D8, D7 EmDash call), blocked-by leaf 1 because it consumes the shared checker and the generated card. No dependency on the raster-rule leaf.

Rejected: 1b logo card (text-logo brands have no logo image; extends the map schema); provisioned brand font (measured ignored); 2b tag-presence-only check (a disguised WebP or missing file passes); remote og:image (no offline byte proof); 3b one leaf. Standing consultant dissent: none.

Drawing (1a):

```text
site-media-publish
   |-- publish media bytes (existing)
   `-- og card script --> public/og-image.jpg (1200x630, name on brand.accent)
astro build --> dist/**.html  og:image = twitter:image = https://site/og-image.jpg
sitemap-shape gate --> decode bytes: JPG/PNG, >=1200x630, <=8MB, else FAIL page/tag/URL/fix
```

Correction, 2026-11-08, A's pick under autopilot at the handoff review (B focused checks slots/leaf-final-check-B.md, slots/leaf-final2-check-B.md: none on the result):
- D6 cut: no test on main renders `.astro` layouts, so the kit layout's base handling is not changed; a non-root-base site whose tags miss the base fails the D7 gate with a named fix (signpost 6a). Recorded under Off route.
- D9 reversed to one leaf, social-preview-card: the split made the generated card and shared checker a cross-leaf chain needing a spine in full verify, and no EmDash test runs in `framework:verify` (package.json framework:verify tree, checked by A and B); one leaf removes the chain. Rejected: linking the EmDash conversion suite into full verify (adds a slow suite to every merge for one chart).
