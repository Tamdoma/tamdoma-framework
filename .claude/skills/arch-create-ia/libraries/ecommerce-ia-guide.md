# E-Commerce IA Guide (Catalog Taxonomy and Content-Commerce Integration)

## Catalog Taxonomy Principles

### MECE (Mutually Exclusive, Collectively Exhaustive)

Every product belongs to exactly one category path. The sum of all categories covers the entire catalog.

- **Mutually Exclusive:** No product should logically fit into two categories. If it does, the categories are not distinct enough — merge them or redefine boundaries.
- **Collectively Exhaustive:** Every product in the catalog has a home. No product is left uncategorized.

**Test:** Pick any product at random. Can you place it in exactly one category without hesitation? If not, revise the taxonomy.

### Balanced Depth

Avoid extremes in taxonomy depth:

| Problem | Symptom | Fix |
|---------|---------|-----|
| **Too flat** | Category pages with 200+ products, no way to narrow down | Add subcategories |
| **Too deep** | 5+ clicks to reach a product, confusing breadcrumbs | Flatten by merging intermediate levels |
| **Unbalanced** | One department has 4 levels, another has 1 | Normalize depth across similar-sized sections |

**Target depth by catalog size:**

| Catalog Size | Depth Strategy | Structure |
|-------------|----------------|-----------|
| < 50 | **Flat** — 1 level | Products listed directly, minimal categorization |
| 50 – 500 | **Categories** | Departments → Categories → Products |
| 500+ | **Subcategories** | Departments → Categories → Subcategories → Products |

For very large catalogs (2,000+), consider faceted navigation for further filtering.

### User-Centric Naming

Name categories the way customers think, not the way the business organizes internally.

| Internal Term | Customer-Facing Term |
|--------------|---------------------|
| "SKU Category 4A" | "Kitchen Appliances" |
| "Soft Goods Division" | "Clothing & Apparel" |
| "Consumables" | "Food & Beverages" |
| "Capital Equipment" | "Large Appliances" |

**Research approach:** Check what competitors call similar categories. Look at how customers search (Google autocomplete, site search logs). Use language that matches shopping behavior.

## Category Page SEO

### Why Category Pages Matter

Category pages often rank better than individual product pages for generic keywords:
- **"running shoes"** → Category page ranks (broad intent, user wants to browse options)
- **"Nike Air Zoom Pegasus 40"** → Product page ranks (specific intent, user knows what they want)

### Category Page Optimization

| Element | Guideline |
|---------|-----------|
| **Title tag** | "[Category Name] - Shop [Brand/Store]" |
| **H1** | Category name, clear and descriptive |
| **Description text** | 150-300 words of unique category description above or below products |
| **Product count** | Display number of products ("Showing 48 running shoes") — signals breadth to search engines |
| **Filters** | Provide useful filters (price, brand, size, color) without creating crawlable duplicate pages |
| **Internal links** | Link to subcategories, related categories, and relevant buying guides |

### Common Category Page Mistakes

- No unique text content (just a grid of products)
- Identical meta descriptions across categories
- A category whose query is the same as its only product's (place the product directly under the parent instead)
- Category names that are too clever (users cannot find them)

## Faceted Navigation

### Filters vs Categories

| Mechanism | URL Behavior | Use For |
|-----------|-------------|---------|
| **Categories** | Separate URL (`/shoes/running`) | Primary product organization, crawlable |
| **Filters** | Same URL with parameters (`/shoes?color=red`) | Narrowing within a category, not crawlable |

### Crawlability Rules

| Rule | Implementation |
|------|---------------|
| Category pages are indexable | Normal URLs, included in sitemap |
| Filter combinations are NOT indexable | `noindex` on filtered pages, or use `robots.txt` to block parameters |
| Canonical tag on filtered pages | Points to the base category URL |
| Avoid parameter explosion | 5 filters with 10 values each = 100,000 potential URLs — block with robots.txt |

### Facet Implementation Patterns

```
INDEXABLE (separate URLs):
/shop/running-shoes              ← category page
/shop/trail-running-shoes        ← subcategory page

NOT INDEXABLE (parameters):
/shop/running-shoes?color=red    ← filter (noindex, canonical to /shop/running-shoes)
/shop/running-shoes?size=10      ← filter (noindex, canonical to /shop/running-shoes)
/shop/running-shoes?sort=price   ← sort (noindex, canonical to /shop/running-shoes)
```

**Exception:** If a filter combination has significant search volume (e.g., "red running shoes"), consider making it a proper category or collection with its own URL.

## Breadcrumb Navigation

### Why Breadcrumbs are Essential

For deep catalogs, breadcrumbs serve three critical purposes:
1. **User navigation** — Users can jump back to any level of the hierarchy
2. **SEO structure** — Google uses breadcrumbs to understand site hierarchy
3. **Rich snippets** — Breadcrumb markup enhances search result appearance

### Breadcrumb Rules

| Rule | Example |
|------|---------|
| Follow taxonomy hierarchy exactly | Home > Electronics > Headphones > Wireless Headphones > [Product] |
| Every intermediate level must be a real page | Do not include non-navigable levels |
| Product breadcrumb shows canonical path | Even if user arrived via search, breadcrumb shows taxonomy path |
| Use Schema.org BreadcrumbList markup | Structured data for rich snippets |

### Multi-Path Products

When a product could logically appear in multiple categories (e.g., "wireless headphones" under both "Headphones" and "Wireless Audio"), the breadcrumb shows the **canonical** category path only. The product page has one canonical URL and one breadcrumb trail.

Collections or cross-links handle the alternate paths without creating duplicate breadcrumbs.

## Content-Commerce Integration

### The Content-Commerce Funnel

Content drives organic traffic at the top of the funnel. Commerce pages convert that traffic at the bottom.

```
INFORMATIONAL (Blog Posts)
    ↓ "What is noise cancellation?"
COMMERCIAL (Buying Guides)
    ↓ "Best noise-cancelling headphones"
TRANSACTIONAL (Product Pages)
    → Sony WH-1000XM5 → Add to Cart
```

### Buying Guides

Buying guides are the bridge between informational content and product pages.

| Attribute | Guideline |
|-----------|-----------|
| **URL** | `/guides/[slug]` |
| **Target keyword** | "best [product type] for [use case]" |
| **Product links** | Minimum 3 product links per guide |
| **Update frequency** | Refresh when products change (new models, discontinued items) |
| **Content** | Genuine recommendations with pros/cons, not just product listings |

### Comparison Pages

Comparison pages capture high-intent "[product A] vs [product B]" searches.

| Attribute | Guideline |
|-----------|-----------|
| **URL** | `/compare/[slug]` |
| **Target keyword** | "[product A] vs [product B]" |
| **Product links** | Links to all compared products |
| **Format** | Side-by-side comparison table + written analysis |
| **Objectivity** | Include genuine pros and cons for each product |

### Blog Content Supporting Commerce

Blog posts build topical authority around product categories:

| Blog Topic Type | Example | Links To |
|----------------|---------|----------|
| Educational | "What is Noise Cancellation?" | Buying guide |
| Trend | "2026 Headphone Trends" | Category page |
| How-to | "How to Set Up Your Home Theater" | Multiple product pages |
| Listicle | "10 Must-Have Travel Accessories" | Product pages |

## Cross-Sell / Upsell in IA

### Product-Level Cross-Links

| Pattern | Implementation | Example |
|---------|---------------|---------|
| **Frequently Bought Together** | Same-cart association data | Phone case + screen protector |
| **Customers Also Viewed** | Browsing behavior data | Similar products in same category |
| **Complete the Look** | Curated complementary items | Shirt + matching pants + belt |
| **You May Also Like** | Algorithmic recommendations | Products from related categories |

### Category-Level Cross-Links

| Pattern | Implementation | Example |
|---------|---------------|---------|
| **Related Categories** | Manual curation or tag-based | "Headphones" → "Headphone Accessories" |
| **Shop by Use Case** | Collections cutting across categories | "Work From Home Essentials" |
| **New Arrivals in [Category]** | Time-based filtering | Latest products in this category |

### IA Implications

Cross-sell and upsell links are **navigational connections**, not separate pages:
- They appear as modules on product and category pages
- They do not create new URLs
- They enhance internal linking naturally
- They should be consistent across the site (every product page has the same cross-sell module types)

## Pagination Strategy

### The Problem

Category pages with 100+ products need pagination. Each approach has SEO tradeoffs.

### Options

| Approach | SEO Impact | UX Impact |
|----------|-----------|-----------|
| **Numbered pages** (`?page=2`) | Each page is crawlable, but deep pages get less link equity | Clear navigation, users can jump to any page |
| **Load more button** | Single URL, all content on one page (eventually) | Faster browsing, no page reloads |
| **Infinite scroll** | Content may not be crawlable if JS-dependent | Seamless browsing, but no footer access |

### Recommended Approach

Use **numbered pagination** with proper implementation:

| Rule | Implementation |
|------|---------------|
| `rel="next"` and `rel="prev"` | Ignored by Google (retired signal); other search engines may still read it |
| View-all option | If catalog is small enough, offer a view-all page with `rel="canonical"` |
| First page is canonical | `?page=1` canonicals to the base URL (no parameter) |
| Product count per page | 24-48 products per page (balance between load time and browse depth) |
| Do not noindex paginated pages | They contain unique product listings |

### Pagination URL Pattern

```
/shoes/running              ← Page 1 (canonical)
/shoes/running?page=2       ← Page 2
/shoes/running?page=3       ← Page 3
```
