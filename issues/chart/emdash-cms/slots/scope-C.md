Slot C.

### 1 · Ecommerce content

Products are build-time data: `[product-slug].md` holds price, specs and images (ecommerce-website.md:568), categories come from `mapping/product-catalog` (arch-create-ia/SKILL.md:202), and cart, checkout and account are functional pages (ecommerce-website.md:634,642). Selling is off route (CHART.md:28).

- **1a (recommended)** Products, categories and prices stay out of EmDash. The shop is the only product record. EmDash holds `pages`, buying guides and comparisons as one family collection, and the `site` entry. Product and category templates keep their build-time data. A guide links to a product by URL.
- **1b** Product copy in EmDash, price and stock from the shop. Two records per product, and a renamed or retired product drifts with no check.
- **1c** Whole catalog in EmDash as a `products` collection with a checkout link field. It copies the shop's catalog and doubles every edit.

Pitfalls: funnel tracking and Product/Offer schema read product IDs (ecommerce-website.md:298,384), so the shop's IDs stay the key. The conversion allowlist rejects product and category templates, so "make products editable" is a new round, not a silent widening.

### 2 · Blog collection

EmDash starts with `category` and `tag` on posts (guides/taxonomies.mdx:8) and adds collections through `schema create` (reference/cli.mdx:403-407). The kit sitemap lists only collections it enumerates (seo-surfaces 1a).

- **2a (recommended)** No blog unless the approved IA has one. The conversion is deterministic from `src/data`, so a collection with no source pages has no source. National-brand's resource section (national-brand-website.md:632) maps to `posts` when present. Later, "add a blog" is one mapping-script run in update mode (content-authority 1a) adding `posts`, taxonomies, the archive template and the sitemap entry, then the first-boot checks.
- **2b** Every site gets an empty `posts` collection. Editors see an empty "Posts", the archive renders empty, and the crawl has nothing to compare.
- **2c** Blog on by a blueprint flag. It adds a conversion mode for a case 2a handles.

Pitfall: an empty collection still needs its sitemap cache tag (seo-surfaces 1a), so 2b costs checks for nothing.

### 3 · Advertising landing page

One conversion page plus legal pages, provider forms declared in `forms.yaml` (advertising-landing-page.md:188,1303-1304), analytics applied after deploy (:199-206).

- **3a (recommended)** Same extension, same attach point after `analytics-apply-execute` (runtime-shape 3a), on request only. One `pages` collection, hero and footer fixed, sections as blocks. Forms keep provider wiring in code with heading and intro in the block (content-model 1a). Tracking parameters stay in page script.
- **3b** One shared EmDash site per client for all landing pages. Separate Workers can't share a D1, and one Worker with many domains breaks the one-domain go-live.
- **3c** Never offer it. INTAKE says clients change their stuff inside, so the offer stays.

Pitfalls: each EmDash landing page costs one Worker, D1, R2 and cron trigger. Free caps are 10 D1 and 5 cron (deploy-runtime.md:13,18), so five pages fill an account. Many pages need a paid account or static pages. A/B variants are code routes, not editable blocks.
