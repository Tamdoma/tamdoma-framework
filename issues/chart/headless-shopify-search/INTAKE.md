# Intake: headless-shopify-search

## Scope
An explicitly owned headless Shopify setup keeps the Shopify storefront out of search without breaking checkout and gives a verifiable Merchant Center path. First settle who owns it. One standalone issue, completion owner for #114.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#114
- Operator: 2026-10-01 chart-issues note and split answer "1a, 2a"

## Source: Tamdoma/tamdoma-framework#114
# Headless Shopify: storefront stays indexable (JS-only redirect) and Merchant Center setup gaps

Source: Tamdoma/tamdoma-framework#114
URL: https://github.com/Tamdoma/tamdoma-framework/issues/114

Unverified intake.

## Observation
On a headless Shopify build (SeeBeyond Medicine, Astro site on Cloudflare Workers), the Shopify storefront redirect snippet `shopify-scripts/theme-redirect.liquid` (pasted into `layout/theme.liquid`) sends visitors to the Astro site only with JavaScript (`window.location.replace`). The Shopify storefront (`shop.<domain>`) still:
- returns HTTP 200 on product and collection pages,
- publishes a sitemap listing every product (91 product URLs in this project),
- serves `robots.txt` with `Allow: /`,
- has no `noindex` and no canonical tag.

So Google can index Shopify product pages as duplicates of the Astro `/shop/` pages. The project added `<meta name="robots" content="noindex">` at the top of the snippet (commit 6957c0ea7 in MDConsultingNY/see-beyond); the theme layout does not render checkout, so checkout, order status and account pages are unaffected.

Related Google Merchant Center observations from the same launch:
1. Domain verification with the HTML file method is unreliable on Cloudflare Workers static assets, which redirect `/file.html` to `/file`; the `google-site-verification` meta tag on the home page worked.
2. After adding the Astro feed (`/google-merchant-feed.xml`), Merchant Center also held 69 "Found by Google" products crawled from the old shop domain; all were disapproved as "Mismatched online store URL" and duplicated the feed.
3. Feed images: Shopify featured images that are SVG, or a placeholder logo, are passed straight into `g:image_link`; Google does not accept SVG.
4. Rx and CBD product types in the feed were disapproved (prescription drugs / illegal drugs policies, LegitScript certification required).
5. All feed items showed "Missing local inventory data" for free local listings.

## Location
Headless Shopify template: `shopify-scripts/theme-redirect.liquid` and its README; Astro `google-merchant-feed.xml` route; Google Merchant Center onboarding for headless Shopify stores.

## Reproduction
1. Build a headless Shopify store with the framework and paste `theme-redirect.liquid` into the Shopify theme.
2. `curl -I https://shop.<domain>/products/<handle>` returns 200; `/sitemap.xml` lists products; page has no robots meta or canonical.
3. Verify the domain and add the feed in Merchant Center; inspect Products → Needs attention.
Frequency: every headless Shopify build using this snippet.

## Expected behavior
Shopify storefront pages are kept out of search (snippet ships with the noindex line, README explains it), and the headless Shopify guide covers Merchant Center setup: meta-tag verification, hiding "Found by Google" duplicates, image formats Google accepts in the feed, product types Google disapproves, and the free local listings setting.

## Urgency
Moderate SEO impact: duplicate product pages in Google search and duplicate or disapproved Merchant Center listings for every headless store. Workaround: add the noindex line to the theme manually and handle Merchant Center steps by hand.

## Source: operator 2026-10-01
Let's chart everything that we need to chart. Use slot B conusltant (exists).

Split answer: "1a, 2a" (six charts, one per seed, the satellite size defect as a leaf under #115, browser-core-path first).

## Agent findings
- (A,B) None of the named artifacts (`shopify-scripts/theme-redirect.liquid`, its README, a headless guide, `google-merchant-feed.xml`) exist in the framework or its history. They are consumer artifacts (MDConsultingNY/see-beyond).
- (A,B) Ecommerce selling and product routes are deferred to a later akrogon addon by operator lock (`issues/chart/emdash-cms/CHART.md:38`, `issues/closed/landing-multi-offer/offer-join-deploy/design.md:33`).
- (A) The Astro side already handles noindex and canonical (`.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:54,78-79`).
- (B) Google noindex guidance requires the page stay crawlable. Merchant image rules list raster formats only.

Territory map: chart/browser-core-path/slots/map-A.md, map-B.md, map-merged.md, map-rebuttal-B.md (all six seeds).
