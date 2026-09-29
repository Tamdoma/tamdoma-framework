This round settles the edges of the offer: what an ecommerce site puts in EmDash, whether sites get a blog they didn't plan, and how a landing page uses the extension. Paths under `.claude/workspaces/`, `.claude/skills/` or the EmDash clone, read 2026-09-29.

### 1 · On an ecommerce site, which content goes into EmDash?

Today the framework has no shop connection. Products are build-time files: `[product-slug].md` with price, specs and images (website/blueprints/ecommerce-website.md:563-568), categories come from `mapping/product-catalog` (:633), and cart, checkout and account are functional pages (:634,642). Funnel tracking and Product/Offer schema key on product IDs (:298,384, C). The Astro example joins description, image, price and an add-to-cart ID in one island (dev-build-astro/libraries/islands-patterns.md:128-144, B). Selling is off route.

Research: operator · INTAKE "products and selling is usually done with Shopify or something else" · better-than-training · sources above · both peers keep products out of EmDash.

- **1a (recommended, A,C; B on keeping products out)** Products and categories stay out of EmDash. Their pages keep rendering from `src/data`, changed through code and Builds. This is the one recorded exception to "EmDash is the source of truth after import", so product fixes never go through the REST update path (C). EmDash holds everything else: homepage, about, policies, buying guides and comparisons, blog when planned, menus and the `site` entry. A guide links to a product by URL. Product and category routes render on request like other pages, not prerendered, so the header and menu the client edits show there too (A). The kit sitemap adds these build-time routes next to EmDash entries (A).
- **1b** Product copy and images in EmDash, price, stock and checkout elsewhere. Every product lives in two places, and a renamed or retired product drifts with no check (B,C).
- **1c** The whole catalog as an EmDash `products` collection. It copies the shop's job and doubles every edit (C).

Pitfalls: this narrows "all content editable" for commerce, which matches the operator's first-iteration cut. B would treat an outside shop as the product record. The framework has no shop connection today, so the build-time files are what exists. If a client also runs a shop with the same products, that two-record drift already exists in the static build and EmDash doesn't add to it (B). A prerendered product page would keep an old menu after a client edit, so the conversion refuses prerender on those routes (A). Category introductions stay with their category page, so each page has one owner (A,C; B would put intros in EmDash).

### 2 · Does every EmDash site get a blog, even if the plan has none?

The conversion is deterministic from `src/data`, so a blog with no source pages has nothing to convert and nothing for the crawl to compare (C). EmDash's built-in default seed creates `posts` (packages/core/src/seed/default.ts:1-21, B), so the project seed must replace it and first boot checks the collection list (B).

Research: better-than-training · themes/seed-files.mdx:14-19 (seed discovery order), guides/taxonomies.mdx:8, national-brand-website.md:632 (resource section) · both peers chose no default blog.

- **2a (recommended, A,B,C)** A blog only when the approved IA has one, such as national-brand's resources section. Existing article routes keep their URLs. No extra category or tag archives unless planned. When a client later wants a blog, it's an agency change: new collection, template, sitemap entry and first-boot checks, shipped through code and Builds. Editors then write posts. The original seed is never reapplied over live content (B).
- **2b** Every site gets an empty `posts` collection. Clients see an empty "Posts", the archive renders empty, and it adds templates and checks for pages nobody planned (B,C).
- **2c** A blog switch in the blueprint. A second conversion mode for a case 2a already covers (C).

### 3 · How does an advertising landing page use the extension?

A landing page is one conversion page plus legal pages, with provider forms in `forms.yaml` and analytics applied after deploy (landing-pages/blueprints/advertising-landing-page.md:182,188,1290-1313). A/B variants are routes like `/v/a`, at most three, each tracked in `variant-manifest.json` so validation catches drift (:771-773).

Research: better-than-training · sources above, deploy-runtime.md:18 (5 cron triggers per free account), developers.cloudflare.com/workers/platform/pricing (Workers Paid is $5 per account, not per Worker, B) · both peers offer it on request with the same attach point. They split on variants.

- **3a (recommended, A; C on variants in code)** Same extension, offered on request, attached after `analytics-apply-execute`. The main page is one `pages` entry with sections as blocks, and the client edits it. Each variant route renders that same entry and swaps in its approved headline and CTA from code. A shared-section edit then reaches every variant at once, and the manifest stays true because the variant slots never change in EmDash (B,C). Forms, pixels and tracking parameters stay in code (B,C). The crawl checks form submission, consent and click-ID retention on a warm cache hit (B).
- **3b** Each variant route is its own `pages` entry, so the client can edit variant headlines too. A shared-section edit then lands on one variant only, the manifest goes stale and the next Builds validation fails, or the drift check is dropped (B,C).
- **3c** One shared EmDash site for all of a client's landing pages. It breaks the one-Worker, one-domain deploy (C).

Pitfalls: each deployed EmDash site is its own Worker, D1, R2 and cron trigger. Variants and legal pages share that one site, so the count is sites, not pages (B). A free account holds five EmDash sites because of its cron limit, so an agency with many edited campaigns needs Workers Paid, at $5 per account (B,C). Under 3a, variant headlines and CTAs change through code, not the dashboard.

Reply `1a 2a 3a`, or a numbered free-text answer.

Challenge check
- 3a vs 3b: 3a keeps the blueprint's variant contract (only headline and CTA differ). 3b edits more but breaks the drift check. A first recommended 3b-style entries. B and C showed it drops the contract, so A moved to 3a.
- 1a is an exception to the source-of-truth lock, recorded on purpose (C).
- Rebuttals (`scope-rebuttal-{B,C}.md`) corrected: B's product-owner attribution, cost counted per site not per page (B), variant contract and stale manifest (B,C), the lock exception (C).
- Category intros: B would move them into EmDash. A,C keep one owner per page.
