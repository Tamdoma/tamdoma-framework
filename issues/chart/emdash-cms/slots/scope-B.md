Evidence: `S` = `.claude/skills/`, `W` = `.claude/workspaces/`, `E` = supplied EmDash clone. Recommendations preserve the Taken decisions.

### Q1. Ecommerce boundary

**O1, recommended:** keep product records entirely with the shop platform, including descriptions, images, category membership, prices, stock, cart and checkout. EmDash owns homepage, about, policies, guides, approved blog content and editorial category introductions. Shop-owned identifiers and purchase destinations remain integration configuration. Do not copy a product catalog into EmDash or introduce synchronization.

**O2:** EmDash owns product descriptions/images while the shop owns transactions. This requires stable product IDs, explicit field ownership and joined rendering. Pitfall: duplicate product records drift in naming, variants, images, URLs and availability. Reject this added integration for iteration one.

The existing blueprint includes catalog and commerce routes (`W/website/blueprints/ecommerce-website.md:630–635`). Product guidance includes prices/availability (`S/arch-create-ia/libraries/product-page-guide.md:38–42`), and the Astro example combines description/image/price with an AddToCart product ID (`S/dev-build-astro/libraries/islands-patterns.md:128–144`). Extraction writes component-shaped per-route/family files (`subroutines/phases/content-extraction.md:120–146` under that skill), not a guaranteed shop adapter. Conversion must identify ownership from the actual project, not assume Shopify already supplies these values. Preserve existing commerce behavior and verify links without migrating it. This explicitly narrows “every family” for commerce. `arch-define-entity/SKILL.md:3–4` concerns satellite personas, not catalog modeling.

### Q2. Blog default

**O3, recommended:** only include a blog when the approved IA includes it, even if initially empty. Convert existing article families without renaming their routes. Do not automatically add blog categories/tags or archives.

**O4:** add a complete blog to every site. Reject: it adds unapproved templates, navigation and verification work, not merely a collection.

Pitfall: the built-in seed creates posts (`E/packages/core/src/seed/default.ts:1–21`). Supply the project seed and verify resulting collections. Discovery order is documented in `E/docs/src/content/docs/themes/seed-files.mdx:14–19`. The blog starter separately defines posts/taxonomies and implements routes (`templates/blog-cloudflare/seed/seed.json:13–97`, `src/pages/posts/[slug].astro:23–29`). Later blog requests require agency schema/template deployment, sitemap/cache integration and crawl verification. Editors then add posts. Do not reimport the original seed over live content.

### Q3. Advertising pages

**O5, recommended when accepted:** use ordinary pages/site collections and approved blocks. Keep variants, disclaimer and privacy routes. Forms, credentials, pixels and event logic remain code/provider-owned (`W/landing-pages/blueprints/advertising-landing-page.md:1290–1313`). Verify submission, consent, conversion events and UTM/click-ID retention after conversion and on warm cache hits.

One Worker/D1/R2 per deployed site, not per URL. Same-site campaigns share that stack. Separate sites multiply admin, backup and upgrade work. Billing follows usage: Workers Paid starts at $5/account, not per Worker ([Workers](https://developers.cloudflare.com/workers/platform/pricing/)), with [D1](https://developers.cloudflare.com/d1/platform/pricing/) and [R2](https://developers.cloudflare.com/r2/pricing/) usage/storage charges. Include the already-selected Images Paid requirement.

**O6:** decline EmDash for campaigns without client editing needs. Preserve the optional extension. Do not introduce cross-site tenancy merely to consolidate landing pages.
