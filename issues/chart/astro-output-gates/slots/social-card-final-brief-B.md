# Brief for slot B: focused final-shape check, fork social-card (round 1, A's autopilot pick 1a 2a 3a)

Reading rule: as in your first brief.

Proposed final shape (corrections from your rebuttal marked [C]):

1. Producer (leaf 1): a sharp generator under dev-build-astro/scripts, invoked by phases/site-media-publish after bytes land, writes `public/og-image.jpg` (1200x630 JPEG, target under 300 KB): the site name, escaped, in `semantic.colors.<mode>.brand.onAccent` on `brand.accent`, system default sans. Missing site name or colors halt naming the input. Outside the publisher's map ownership. One sitewide default, regenerated each run. [C] The promise is limited to Latin-script site names; proof renders an accented Latin name (e.g. "Café Ñandú & Co.") and records the JPEG path as evidence; non-Latin scripts are a stated limit, no font subsystem.
2. Kit layout (leaf 1): `kit/pattern-layout-template.astro` keeps `/og-image.jpg` as default, adds the configured base exactly once, absolute against the site origin.
3. Gate (leaf 1): shared social-image checker in `scripts/verify-sitemap.js`, called from `verifyDist`: every HTML page except 404 (noindex included) has exactly one non-empty og:image and twitter:image, absolute http(s), identical, same-site only, resolved to a real file; bytes decoded with sharp: JPEG/PNG, width >= 1200, height >= 630, <= 8 MB; decode cached per URL; findings name page, tag, URL, property, fix; blocking, no waiver. [C] Astro URL identity from dist `.build-origin.json` (the record verifySitemap already uses for og:url).
4. EmDash (leaf 2, blocked-by leaf 1): `kit/emdash/pattern-emdash-layout.astro` uses the same default when `seo.ogImage` is null and makes overrides absolute; crawl-compare fetches each distinct same-site social image from the crawled runtime into dist-emdash, requiring a successful image response; `verifyEmdashDist` calls the shared checker. [C] EmDash URL identity from the approved static origin conversion pins (convert-shared readBuildOrigin / offer-routes pinSiteUrl), the crawl record being transport only; tested with production-host tags through a localhost crawl with production requests disabled.
5. No dependency on the raster-rule leaf.

Check only: does anything in 1-5 contradict what you accepted or the code you inspected? Return "none" or each defect with evidence.

Return file: /home/ivan/Work/infra/tamdoma/framework/issues/chart/astro-output-gates/slots/social-card-final-check-B.md

When the return file is written, run: hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/astro-output-gates/slots/social-card-final-check-B.md"
