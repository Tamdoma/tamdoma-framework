---
name: ecommerce-schema-recommendation
parent_skill: test-audit-technical-seo
version: "1.0.2"
inputs:
  required:
  - key: scope
    type: string
    description: Mode selector (setup|crawl|planning|validation|full|crawl-only|architecture-only|security-only)
  - key: page_plan_path
    type: path
    description: IA page plan (page-plan.yaml); its routes[] are the planned pages.
  - key: wireframes_path
    type: path
    description: Wireframes dir, read per route through read-wireframes.ts.
  - key: business_data_path
    type: path
    description: Client business folder.
  optional:
  - key: target_url
    type: string
    description: Website URL or local project path (validation modes)
  - key: business_name
    type: string
    description: Business name for title formatting (optional)
  - key: business_type
    type: string
    description: Business type (PLB, SAB, B2B, B2C, D2C, marketplace)
  - key: business_scope
    type: string
    description: Planning scope override (LOCAL, NATIONAL, ECOMMERCE). Auto-detected from business_type if omitted.
  - key: has_ecommerce
    type: boolean
    description: True if business has ecommerce addon. Loads ecommerce schema/meta subroutines additionally.
  - key: business_schema_type
    type: string
    description: Specific Schema.org type for local planning mode (e.g., Electrician, Dentist, Attorney). Required when scope=planning and business_scope=LOCAL.
  - key: pages
    type: array
    items_type: string
    description: Specific URLs to audit (optional)
  - key: prior_meta_mapping
    type: path
    description: Planning output path for implementation verification (optional)
  - key: prior_audit_path
    type: path
    description: Prior audit path for comparison (optional)
  - key: analytics_config_path
    type: path
    description: Analytics config path used by analytics-in-scope audit flows
  variants:
  - when:
      scope: setup
    optional:
    - key: target_url
      type: string
      description: Target website URL if already known during preflight
  - when:
      scope: crawl
    required:
    - key: target_url
      type: string
      description: Website URL to crawl through the SEO Spider integration
  - when:
      scope: planning
    required:
    - key: page_plan_path
      type: path
      description: IA page plan (page-plan.yaml); its routes[] are the planned pages.
    - key: wireframes_path
      type: path
      description: Wireframes dir, read per route through read-wireframes.ts.
    - key: business_data_path
      type: path
      description: Client business folder.
    optional:
    - key: business_schema_type
      type: string
      description: Specific Schema.org type (e.g., Electrician, Dentist). Required for LOCAL scope only.
  - when:
      scope: validation
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
  - when:
      scope: full
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
  - when:
      scope: crawl-only
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
  - when:
      scope: architecture-only
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
  - when:
      scope: security-only
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
---

# Subroutine: planning/ecommerce-schema-recommendation

## Purpose

Recommend JSON-LD schema types for e-commerce page types — covering product pages, category listings, buying guides, and functional pages with a focus on rich result eligibility (product snippets, merchant listings).

> *This subroutine handles e-commerce schema. For national brand schema, see `planning/national-schema-recommendation.md`. For local business schema, see `planning/schema-recommendation.md`.*

## When to Use

Invoke during Planning Mode (Step P4) of test-audit-technical-seo when scope is **ecommerce**.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `page_plan_path` | path | Yes | IA page plan; its `routes[]` are the planned pages |
| `wireframes_path` | path | Yes | Wireframes dir, read per route through the shared reader |
| `business_data_path` | path | Yes | Client business folder |
| `business_name` | string | Yes | Brand or store name |
| `ecommerce_model` | string | Yes | `D2C` (direct-to-consumer), `marketplace`, or `hybrid` |

> **Input Resolution:** The planned pages are exactly the page plan's `routes[]`. Each route's template type (HOME, PRODUCT, CATEGORY, COLLECTION, BUYING_GUIDE, COMPARISON, FUNCTIONAL) and section ids come from `bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes <wireframes_path> --route <route>`, which prints `stem`, `template_type`, `sections`, `page_brief` and `locks`. `ecommerce_model` and entity values come from the business records under `business_data_path`. If `ecommerce_model` is ambiguous (e.g., brand sells on own site AND third-party marketplaces), request clarification before proceeding. Never write sections or slugs.

## Process

### 1. Schema Architecture for E-Commerce

E-commerce sites use **Organization** as the root entity on the homepage, with **Product** as the dominant entity on product detail pages. Category and collection pages use **ItemList** to represent product listings.

### 2. Reference ID Convention

| ID Pattern | Entity Type | Defined On |
|------------|-------------|------------|
| `[Home_URL]#organization` | Organization | Every page (full on HOME, compact elsewhere) |
| `[Home_URL]#website` | WebSite (with SearchAction) | HOME page only |
| `[Current_URL]#webpage` | WebPage or subtype | All pages |
| `[Current_URL]#breadcrumb` | BreadcrumbList | All pages |
| `[Current_URL]#product` | Product | PRODUCT pages |
| `[Current_URL]#offer` | Offer (nested in Product) | PRODUCT pages |
| `[Current_URL]#rating` | AggregateRating (nested in Product) | PRODUCT pages with reviews |
| `[Current_URL]#itemlist` | ItemList | CATEGORY and COLLECTION pages |

### 3. Page Type to Schema Mapping

The Page Type column is the route view's `template_type`. FAQPage is not used: FAQ rich results stopped 2026-05.

| Page Type | Primary Schema | Secondary Schema | Notes |
|-----------|---------------|-----------------|-------|
| HOME | Organization, WebSite | WebPage, BreadcrumbList | Full Organization with `logo`, `sameAs`. WebSite with `potentialAction` (SearchAction) for site search. |
| PRODUCT | Product | WebPage, BreadcrumbList, Organization (compact) | Must include required Product properties (see section 4). Add AggregateRating if reviews exist. |
| CATEGORY | ItemList, CollectionPage | BreadcrumbList, Organization (compact) | ItemList with `itemListElement` referencing each product URL. CollectionPage as WebPage subtype. |
| COLLECTION | ItemList, CollectionPage | BreadcrumbList, Organization (compact) | Same as CATEGORY. Used for curated/seasonal groupings. |
| BUYING-GUIDE | Article | WebPage, ItemList, BreadcrumbList, Organization (compact) | Article for the editorial content. Optional ItemList for product recommendations embedded in the guide. |
| COMPARISON | Article | WebPage, BreadcrumbList, Organization (compact) | Article with `headline`, `author`, `datePublished`. Avoid Product schema here (page compares, does not sell). |
| FUNCTIONAL | WebPage | BreadcrumbList, Organization (compact) | Cart, checkout, account, search results. Apply `noindex` — no rich schema except BreadcrumbList, which remains on all pages. |

### 4. Required Product Schema Properties

Product pages must include these properties to be eligible for Google Merchant rich results:

```json
{
  "@type": "Product",
  "@id": "[Current_URL]#product",
  "name": "[product_name]",
  "description": "[product_description]",
  "image": ["[image_url_1]", "[image_url_2]"],
  "sku": "[sku]",
  "brand": {
    "@type": "Brand",
    "name": "[brand_name]"
  },
  "offers": {
    "@type": "Offer",
    "@id": "[Current_URL]#offer",
    "url": "[Current_URL]",
    "price": "[price]",
    "priceCurrency": "[currency_code]",
    "availability": "https://schema.org/InStock",
    "priceValidUntil": "[date]",
    "itemCondition": "https://schema.org/NewCondition"
  }
}
```

**Conditional properties:**

| Property | When to Include | Schema |
|----------|----------------|--------|
| `aggregateRating` | Product has customer reviews | `AggregateRating` with `ratingValue`, `reviewCount` |
| `review` | Individual reviews displayed | Array of `Review` with `author`, `reviewRating` |
| `gtin`, `mpn` | Product has manufacturer IDs | String values for barcode/part number |
| `color`, `size` | Variant attributes visible | String values |

### 5. ItemList for Category Pages

```json
{
  "@type": "ItemList",
  "@id": "[Current_URL]#itemlist",
  "itemListElement": [
    {
      "@type": "ListItem",
      "position": 1,
      "url": "[Product_URL_1]"
    },
    {
      "@type": "ListItem",
      "position": 2,
      "url": "[Product_URL_2]"
    }
  ]
}
```

### 6. BreadcrumbList Template (All Pages)

```json
{
  "@type": "BreadcrumbList",
  "@id": "[Current_URL]#breadcrumb",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Home", "item": "[Home_URL]" },
    { "@type": "ListItem", "position": 2, "name": "[Category]", "item": "[Category_URL]" },
    { "@type": "ListItem", "position": 3, "name": "[Current Page]", "item": "[Current_URL]" }
  ]
}
```

### 7. E-Commerce Model Nuances

| Concern | D2C | Marketplace | Hybrid |
|---------|-----|------------|--------|
| Brand in Product schema | Own brand only | Seller's brand attribute | Both own + third-party |
| Offer schema | Single Offer per product | Multiple Offers (AggregateOffer) | Varies by product |
| Seller property | Omit (implied) | Include `seller` with Organization | Include when third-party |
| Review sourcing | First-party reviews | Aggregated from sellers | Mixed sources flagged |

## Output

Returns schema recommendations per page type with:
- Recommended `@type` values per page
- JSON-LD template snippets with placeholder tokens
- Required vs conditional property checklist for Product schema
- Notes on e-commerce model-specific variations
- One machine plan block and one sources block (below)

## Machine Plan

Write exactly one machine plan block: the marker `<!-- schema-plan:v1 -->` immediately followed by one fenced `json` block. That block is the only machine-read region of the artifact; the prose and JSON-LD examples above it stay human documentation. Emit exactly one such block per artifact — never more, never inside a section.

Plan shape (`plan_format` is the literal `"schema-plan/v1"`):

```json
{
  "plan_format": "schema-plan/v1",
  "scope": "ecommerce",
  "producer_revision": "ecommerce-schema-recommendation@<this file's frontmatter version>",
  "tokens": ["site-url", "business-name", "..."],
  "templates": { "<NAME>": {"graph": [{"@type": "...", "@id": "<@id pattern>", "...": "..."}]} },
  "routes": { "/route": {"template": "<NAME>", "tokens": {"<name>": "<value>"}} }
}
```

- `scope`: `"ecommerce"`.
- `producer_revision`: `ecommerce-schema-recommendation@` + the `version` in this file's frontmatter.
- `tokens`: canonical name of every substitution token the plan uses (`[Home_URL]`/`[site-url]` → `home-url`/`site-url`, `[product_name]` → `product-name`, `[Current_URL]` → `current-url`).
- `templates`: one entry per template type this subroutine documents, keyed by the template-type name the route views carry — HOME, PRODUCT, CATEGORY, COLLECTION, BUYING-GUIDE, COMPARISON, FUNCTIONAL. Each entry is `{ "graph": [...] }` carrying the entity array of this doc's own template example verbatim per the section 3 mapping — bracket tokens and the section 2 `@id` convention kept (`[site-url]#organization`, the page's `#webpage`/`#breadcrumb`/`#product`/`#offer`/`#rating`/`#itemlist` patterns, `[site-url]#website` on HOME only), Organization on every page (full on HOME, compact elsewhere) plus the page type's primary schema and BreadcrumbList (FUNCTIONAL pages are WebPage + BreadcrumbList only, matching their noindex guidance). Product's graph follows the section 4 required set (name, description, image, sku, brand, offers with price/priceCurrency/availability); conditional entities/properties (aggregateRating, review, gtin/mpn) appear only when the page meets the documented condition. Add nothing the examples do not already carry. The reader derives the checkable requirements — ids, required entities/properties/relationships — from this graph; do not author descriptor fields.
- `routes`: bind every page-plan route to the template its view's `template_type` names. Where the producer already knows a route's token values (e.g. its `current-url`, `product-name`, `sku`), set them under that route's `tokens`.

## Sources Block

After the machine plan block, write one sources block: the marker `<!-- schema-sources:v1 -->` followed by one fenced `json` block.

```json
{ "routes": { "/route": { "<entity @id as written in the template graph>": { "section": "<section id>" } } } }
```

- Give every top-level graph entity of each planned route's bound template one entry, keyed by its `@id` exactly as the template graph writes it.
- `{ "section": "<id>" }` cites a section from that route's own `sections` list in its read-wireframes view.
- `{ "fact": "<business-relative file>[#key.path]" }` cites a business record instead, for example `facts/trust.yaml#disclosures` or `business/info.md`. The file must exist under `business_data_path`, and a `#key.path` must resolve to a non-blank value.
- Cite whichever section or fact backs the entity.

## Validation

- [ ] Every route view `template_type` has at least one schema recommendation
- [ ] Product schema includes all required properties (name, description, image, sku, brand, offers)
- [ ] Offer schema includes price, priceCurrency, and availability
- [ ] AggregateRating only recommended when reviews actually exist
- [ ] ItemList recommended on CATEGORY and COLLECTION pages
- [ ] BreadcrumbList recommended on all pages
- [ ] Organization schema on every page (full on HOME, compact on inner pages)
- [ ] FUNCTIONAL pages marked as noindex with no rich schema except BreadcrumbList
- [ ] E-commerce model nuances applied correctly (D2C vs marketplace vs hybrid)
- [ ] Exactly one `<!-- schema-plan:v1 -->` + fenced json block before the sources block; `scope` is `ecommerce`; every page-plan route binds a declared template; plan requirements mirror the mapping table, nothing extra
- [ ] One `<!-- schema-sources:v1 -->` block after the plan; every top-level entity of each route's template cites a section of that route or an existing business fact
