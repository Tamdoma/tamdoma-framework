# Intake: storefront-build-quality

## Scope
Website builds catch what reached production on the Face Med Store: internal links to missing pages, oversized remote CDN images, cards whose photo and title do not navigate, and a phone product page whose price and buy action sit below the first screen.

Grouping approved by operator 2026-10-10 ("1a").

## Provenance
- GitHub: Tamdoma/tamdoma-framework#201
- GitHub: Tamdoma/tamdoma-framework#202
- GitHub: Tamdoma/tamdoma-framework#203
- GitHub: Tamdoma/tamdoma-framework#204
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."

## Source: Tamdoma/tamdoma-framework#201
# No build check catches internal links that point at pages which do not exist (breadcrumbs 404ed for months)

Source: Tamdoma/tamdoma-framework#201
URL: https://github.com/Tamdoma/tamdoma-framework/issues/201

Unverified intake.

## Observation
On the Face Med Store site (Astro, headless Shopify), five PDO Max thread product pages had a breadcrumb linking to `/product-category/pdo-threads`, a page that was never built and returns 404. It stayed live for months and was only found by hand on 2026-10-08 (fixed in consumer commit 37f86e5a7). Nothing in the build or verification gates flagged it. The only link checks found in the framework are in `cast-draft-changelog` and the SEO content-cluster validation in `test-audit-technical-seo`.

## Location
`dev-build-astro` build/verify gates and `test-verify`, any blueprint that ships an Astro site (seen on a consumer built from the ecommerce-website line).

## Reproduction
1. Add a link (breadcrumb, nav, body) to an internal path with no built page.
2. Run the build and verification phases.
3. Every gate passes; the link 404s in production.
Frequency: every time.

## Expected behavior
A build or verify step should report internal `href`s in `dist/` that resolve to no built page or redirect.

## Urgency
Medium. Broken internal links reach production silently on any site type and hurt crawl and UX. Workaround: manual crawl after deploy.

## Source: Tamdoma/tamdoma-framework#202
# Remote CDN images (Shopify) bypass the optimized-image pattern and ship at full upload size

Source: Tamdoma/tamdoma-framework#202
URL: https://github.com/Tamdoma/tamdoma-framework/issues/202

Unverified intake.

## Observation
On the Face Med Store headless Shopify site, product cards and the product page gallery requested Shopify CDN images at full upload size. The EL Exosomes product page loaded a 1.5 MB image for a slot rendered a few hundred pixels wide. The `dev-build-astro` kit's `pattern-optimized-image-template.astro` covers local images; remote CDN images used plain `<img>` with no width-sized URL, `srcset` or `sizes`, and no gate measured image bytes. Fixed in the consumer in commit 623314904 (width-sized CDN URLs with srcset/sizes, lazy below-fold cards, `fetchpriority="high"` on the PDP main image).

## Location
`dev-build-astro` kit image pattern and `libraries/performance-checklist.md`; any build that renders images from a remote CDN (Shopify Storefront API, other headless commerce/CMS).

## Reproduction
1. Render product images from Shopify `image.url` in cards or a gallery.
2. Build and run the verification phases.
3. Inspect network on the page: full-size originals are downloaded.
Frequency: every remote-image build.

## Expected behavior
Remote CDN images should get the same treatment as local ones (width-sized URLs, srcset/sizes, lazy/priority loading), and verification should flag images far larger than their rendered size.

## Urgency
Medium. Directly hurts LCP and mobile data use on every headless shop. Workaround: hand-written CDN width params per component.

## Source: Tamdoma/tamdoma-framework#203
# Card components make only the small CTA a link, so taps on the card photo and title do nothing

Source: Tamdoma/tamdoma-framework#203
URL: https://github.com/Tamdoma/tamdoma-framework/issues/203

Unverified intake.

## Observation
Microsoft Clarity on the Face Med Store site showed repeated mobile dead taps on product and category card photos and titles. Only the small CTA inside each card was a link. Affected: home category cards, featured products, bundle slider, courses and the product page "You May Also Like" row. Fixed in consumer commit 2b481edff by stretching the existing CTA link over the whole card. No rule about card tap targets was found in the `design-create-components` contracts or the `dev-build-astro` kit; the only matches are in the impeccable native reference files.

## Location
`design-create-components` component contracts and the card patterns built by `dev-build-astro`; any site with cards that lead to one destination.

## Reproduction
1. Build a card component with image, title and a CTA link.
2. On a phone, tap the image or title.
3. Nothing happens; only the CTA navigates.
Frequency: every card built this way.

## Expected behavior
When a card has a single destination, the whole card should be tappable (one link, no nested-link duplication).

## Urgency
Medium. Lost clicks on core browsing paths, visible as dead clicks in Clarity. Workaround: per-component stretched-link fix.

## Source: Tamdoma/tamdoma-framework#204
# ecommerce-website blueprint has no phone first-screen rule: price and Add to Cart fell below the fold

Source: Tamdoma/tamdoma-framework#204
URL: https://github.com/Tamdoma/tamdoma-framework/issues/204

Unverified intake.

## Observation
On the Face Med Store site, a phone (390x844) product page showed promo bar, header, a large title band and the gallery before price and Add to Cart, which sat below the first screen. The promo bar alone was about 160 px tall on phones. Fixed in consumer commits 37f86e5a7 (compact title band, tighter gallery, summary moved below Add to Cart) and f7fc58bb6 (promo bar down to about 96 px). The ecommerce-website blueprint and its wireframe/design phases state no requirement for what must appear on the first phone screen of a product page, and no render check looks at it.

## Location
`.claude/workspaces/website/blueprints/ecommerce-website.md` (wireframe, mockup, component and assembly phases) and render verification.

## Reproduction
1. Build a product page through the blueprint with a promo bar and standard header.
2. Render at 390x844.
3. Price and Add to Cart are not visible without scrolling; no gate reports it.
Frequency: depends on layout; happened on this build.

## Expected behavior
Phone product pages should show price and the primary buy action on the first screen, with header and promo chrome counted against that height, and a render check should confirm it.

## Urgency
Medium-high for commerce sites. Directly affects mobile conversion. Workaround: manual phone review.

## Source: operator 2026-10-10
1a | 2a | 3b | 4a - seed it in blepsis and move the issue there. | My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system. Consult with slot B and C both are active in this herdr tab.

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).
