---
name: ecommerce-seo-validation
parent_skill: test-audit-technical-seo
inputs:
  required:
  - key: scope
    type: string
    description: Mode selector (setup|crawl|planning|validation|full|crawl-only|architecture-only|security-only)
  optional:
  - key: ia_path
    type: path
    description: Path to IA deliverable (planning mode)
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
    required: []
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
  - when:
      mode: codebase
    required:
    - key: codebase_path
      type: path
      description: Local codebase path required when mode is codebase
---

# Subroutine: validation/ecommerce-seo-validation

## Purpose

Validate e-commerce-specific SEO requirements — covering product schema completeness, canonical handling for variants, pagination, faceted navigation, category page content, breadcrumb markup, and out-of-stock page behavior.

> *This subroutine handles e-commerce validation. For general crawling/indexation checks, see `validation/crawling-analysis.md`.*

## When to Use

Invoke during Validation Mode (Steps V3, V4, V8) of test-audit-technical-seo when scope is **ecommerce**.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `target_url` | string | Conditional | Live site URL to audit (required if `mode` is "live-site") |
| `codebase_path` | string | Conditional | Local path to codebase (required if `mode` is "codebase") |

> **Input Resolution:** At least one of `target_url` or `codebase_path` must be provided. If both are available, prefer live-site mode for HTTP status and schema validation, supplemented by codebase inspection for template-level issues.

## Process

### 1. Product Schema Validation

For each product page, verify the presence and completeness of Product JSON-LD:

**Required properties checklist:**

| Property | Required | Valid Value |
|----------|----------|-------------|
| `@type` | Yes | `Product` |
| `name` | Yes | Non-empty string |
| `description` | Recommended | Non-empty string, 50+ characters |
| `image` | Yes | Valid URL(s) |
| `sku` | Recommended | Non-empty string |
| `brand.name` | Recommended | Non-empty string |
| `offers.@type` | Yes | `Offer` or `AggregateOffer` |
| `offers.price` | Yes | Numeric string or number |
| `offers.priceCurrency` | Yes | ISO 4217 code (e.g., `USD`, `EUR`) |
| `offers.availability` | Recommended | Schema.org availability URL |

**Conditional properties:**

| Property | Condition | Check |
|----------|-----------|-------|
| `aggregateRating` | Reviews displayed on page | `ratingValue` and `reviewCount` present |
| `review` | Individual reviews displayed | Each has `author` and `reviewRating` |
| `gtin` or `mpn` | Product has manufacturer IDs | Valid format |

**Live Site Mode:**
```bash
curl -s [product_url] | grep -o '<script type="application/ld+json">.*</script>'
```

**Codebase Mode:**
```bash
# Inspect product page template for JSON-LD generation
grep -r 'application/ld+json' [product_template_path]
```

### 2. Canonical Handling for Variants

Product variants (color, size) often generate separate URLs. Verify canonical strategy:

| Scenario | Expected Behavior |
|----------|------------------|
| Variant URL (e.g., `?color=red`) | `<link rel="canonical">` points to main product URL |
| Variant as separate page (e.g., `/product-red`) | Self-referencing canonical OR canonical to parent product |
| Parameterized variants (`?size=L&color=blue`) | Canonical to main product URL (strip parameters) |

**Check:**
```bash
curl -s [variant_url] | grep 'rel="canonical"'
```

**Flag:** Variant pages that are near-duplicates of the parent product without a canonical to the parent.

### 3. Category Page Pagination

For paginated category pages, verify proper handling:

| Method | Implementation | Check |
|--------|---------------|-------|
| View-all canonical | All paginated pages canonical to view-all page | View-all page exists and loads |
| Infinite scroll | Content accessible without JS | Server-rendered page has product links |

**Live Site Mode:**
```bash
curl -s [category_url]?page=2 | grep -E 'rel="canonical"'
```

**Flag:** Paginated pages with no pagination signals (canonical or noindex).

### 4. Faceted Navigation Audit

Filter/facet URLs (e.g., `?brand=X&price=50-100`) can cause massive index bloat:

| Check | Expected | Finding if Missing |
|-------|----------|-------------------|
| Facet URLs blocked in robots.txt | `Disallow: /*?brand=` or similar | Indexable facets |
| Facet URLs have `noindex` | `<meta name="robots" content="noindex">` | Indexable facets |
| Facet URLs have canonical to base | Canonical points to unfiltered category | Duplicate content |
| Facet parameters in Google Search Console | URL Parameters tool configured | Crawl budget waste |

**Live Site Mode:**
```bash
curl -s "[category_url]?brand=test&sort=price" | grep -E 'noindex|rel="canonical"'
curl -s [domain]/robots.txt | grep -i 'disallow.*\?'
```

**Flag:** Any facet URL combination that is indexable AND does not canonical to the base category.

### 5. Category Page Content Validation

Verify that category pages have unique descriptive content beyond just product grids:

| Check | Expected | Severity if Missing |
|-------|----------|-------------------|
| Category description text | 100+ words of unique content above or below product grid | Medium |
| Unique H1 tag | Descriptive, keyword-rich H1 | Medium |
| Not thin content | Page is not just a product grid with no text | Medium |

**Codebase Mode:**
```bash
# Check category template for content areas beyond product listings
grep -A5 'category.*description\|category.*content' [category_template]
```

### 6. Breadcrumb Markup Validation

Verify BreadcrumbList JSON-LD on all page types:

| Check | Expected |
|-------|----------|
| BreadcrumbList schema present | `@type: BreadcrumbList` in JSON-LD |
| Correct hierarchy | Home > Category > Subcategory > Product |
| Valid URLs in `item` | Each `ListItem` has valid `item` URL |
| Position sequential | Positions start at 1 and increment |

### 7. Out-of-Stock Page Handling

Verify behavior for products that are out of stock:

| Check | Expected | Flag if Wrong |
|-------|----------|--------------|
| HTTP status | 200 (not 404 or 301) | 404 loses page authority; 301 loses product URL |
| Schema availability | `https://schema.org/OutOfStock` | Misleading `InStock` triggers Google penalties |
| Canonical | Self-referencing (keep the URL) | Canonicaling to category loses page signals |
| User experience | Shows alternatives or "notify me" | Empty page with no path forward |

**Live Site Mode:**
```bash
curl -s -o /dev/null -w "%{http_code}" [out_of_stock_url]
curl -s [out_of_stock_url] | grep -o '"availability":"[^"]*"'
```

### 8. Severity Classification

| Finding | Severity | Impact |
|---------|----------|--------|
| Missing Product schema on product pages | High | No product rich results |
| Incomplete Offer in Product schema | High | Rich result ineligible |
| Indexable faceted navigation URLs | High | Massive index bloat, crawl budget waste |
| Missing BreadcrumbList | Medium | No breadcrumb rich results |
| No unique category description | Medium | Thin content, poor ranking signal |
| Near-duplicate variant pages without canonical to parent | Medium | Near-duplicate index entries |
| No pagination signals on paginated pages | Medium | Crawl coverage gaps |
| Out-of-stock page returning 404 | High | Lost page authority and backlinks |
| Out-of-stock schema shows InStock | High | Google policy violation risk |
| Missing AggregateRating when reviews exist | Low | Missed rich result opportunity |

## Output

Returns e-commerce SEO validation report containing:
- Product schema audit (per-page completeness matrix)
- Canonical strategy findings for variants
- Pagination handling assessment
- Faceted navigation index bloat risk
- Category content quality scores
- Breadcrumb markup status
- Out-of-stock page behavior findings
- Summary: total checks run, pass/fail counts by severity, prioritized remediation list

## Validation

- [ ] Product schema checked on all product pages (or representative sample)
- [ ] Canonical tags verified on variant URLs
- [ ] Pagination signals checked on all paginated category pages
- [ ] Faceted navigation URLs tested for indexability
- [ ] Category pages checked for unique descriptive content
- [ ] BreadcrumbList verified on all page types
- [ ] Out-of-stock pages checked for HTTP status and schema accuracy
- [ ] Every finding has severity level assigned
- [ ] Every finding has remediation recommendation
- [ ] Report covers all e-commerce page types in the site
