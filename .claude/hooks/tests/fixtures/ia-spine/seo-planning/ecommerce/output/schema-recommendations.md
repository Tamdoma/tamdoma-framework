---
created: 2026-11-24
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: Fernhollow Tea Co. (ecommerce-website)
business_type: D2C
business_schema_type: Organization
status: complete
---

# Schema Recommendations: Fernhollow Tea Co.

> Schema patterns defined in `subroutines/planning/ecommerce-schema-recommendation.md` (version 1.0.2). See that file for the authoritative templates.

## Overview

This document provides JSON-LD structured data recommendations for each ecommerce template type. Every page carries its entities in a single `@graph` array, so all `@id` references resolve on the same page.

**Business Type:** D2C (`facts/market.yaml#ecommerce_model` = DTC)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/

| Route | Template | Entities |
|-------|----------|----------|
| /shop/sencha | CATEGORY | Organization (compact), CollectionPage, ItemList, BreadcrumbList |

The other templates (HOME, PRODUCT, COLLECTION, BUYING-GUIDE, COMPARISON, FUNCTIONAL) are declared for later routes. No page-plan route binds them in this run.

---

## Self-Contained Schema Pattern

Google processes structured data page by page. Cross-page `@id` references cannot be resolved, so each page includes the Organization entity next to its page-specific entities. The `@id` stays `[site-url]#organization` on every page. Only the property depth changes: full on HOME, compact elsewhere. `[site-url]` is the homepage base URL with a trailing slash.

---

## Schema by Template Type

### CATEGORY Template (bound to /shop/sencha)

**Schema Type:** Organization (compact) + CollectionPage + ItemList + BreadcrumbList in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
    {
      "@type": "CollectionPage",
      "@id": "[Current_URL]#webpage",
      "url": "[Current_URL]",
      "mainEntity": { "@id": "[Current_URL]#itemlist" },
      "breadcrumb": { "@id": "[Current_URL]#breadcrumb" },
      "publisher": { "@id": "[site-url]#organization" }
    },
    {
      "@type": "ItemList",
      "@id": "[Current_URL]#itemlist",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "url": "[Product_URL_1]" }
      ]
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[Current_URL]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[Category]", "item": "[Category_URL]" },
        { "@type": "ListItem", "position": 3, "name": "[Current Page]", "item": "[Current_URL]" }
      ]
    }
  ]
}
```

/shop/sencha values:

- `business-name`: Fernhollow Tea Co. (`business/info.md`)
- `category`: Green Tea. The page plan's `tree_parent` is `/shop/green-tea`, and `products/departments/green-tea.md` lists Sencha under Green Tea.
- `current-page`: Sencha (page plan `name`)
- `product-url-1`: URL of the Sencha 100 g product page. The catalog lists one sencha product (`products/sample-products/sencha-100g.md`), so the ItemList holds one ListItem. The page plan has no product route, so the URL is not set here.
- `site-url`, `current-url`, `category-url`: no business record states the domain. Supply them at build time.

### COLLECTION Template

Same graph as CATEGORY. Used for curated or seasonal groupings.

### PRODUCT Template

**Schema Type:** Organization (compact) + WebPage + Product (with nested Offer) + BreadcrumbList in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
    {
      "@type": "WebPage",
      "@id": "[Current_URL]#webpage",
      "url": "[Current_URL]",
      "mainEntity": { "@id": "[Current_URL]#product" },
      "breadcrumb": { "@id": "[Current_URL]#breadcrumb" },
      "publisher": { "@id": "[site-url]#organization" }
    },
    {
      "@type": "Product",
      "@id": "[Current_URL]#product",
      "name": "[product_name]",
      "description": "[product_description]",
      "image": ["[image_url_1]", "[image_url_2]"],
      "sku": "[sku]",
      "brand": { "@type": "Brand", "name": "[brand_name]" },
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
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[Current_URL]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[Category]", "item": "[Category_URL]" },
        { "@type": "ListItem", "position": 3, "name": "[Current Page]", "item": "[Current_URL]" }
      ]
    }
  ]
}
```

Product property checklist:

| Property | Status | Note |
|----------|--------|------|
| name, description, image, sku, brand | Required | No record states a SKU or product images yet |
| offers.price, offers.priceCurrency, offers.availability | Required | Records give price in USD (Sencha 100 g 14.00, Assam 100 g 12.00) |
| aggregateRating, review | Omitted | No customer reviews exist in the business records |
| gtin, mpn | Omitted | No manufacturer IDs in the records |
| color, size | Omitted | No variant attributes in the records |

### HOME Template

**Schema Type:** Organization (full) + WebSite + WebPage + BreadcrumbList in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "[business-name]",
      "url": "[site-url]",
      "logo": "[logo-url]",
      "sameAs": ["[same-as-url]"]
    },
    {
      "@type": "WebSite",
      "@id": "[site-url]#website",
      "url": "[site-url]",
      "publisher": { "@id": "[site-url]#organization" },
      "potentialAction": {
        "@type": "SearchAction",
        "target": { "@type": "EntryPoint", "urlTemplate": "[site-url]search?q={search_term_string}" },
        "query-input": "required name=search_term_string"
      }
    },
    {
      "@type": "WebPage",
      "@id": "[site-url]#webpage",
      "url": "[site-url]",
      "isPartOf": { "@id": "[site-url]#website" },
      "about": { "@id": "[site-url]#organization" },
      "breadcrumb": { "@id": "[site-url]#breadcrumb" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[site-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }
      ]
    }
  ]
}
```

### BUYING-GUIDE Template

**Schema Type:** Organization (compact) + WebPage + Article + BreadcrumbList in `@graph`. Add an ItemList (`[Current_URL]#itemlist`) only when the guide embeds product recommendations.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
    {
      "@type": "WebPage",
      "@id": "[Current_URL]#webpage",
      "url": "[Current_URL]",
      "mainEntity": { "@id": "[Current_URL]#article" },
      "breadcrumb": { "@id": "[Current_URL]#breadcrumb" }
    },
    {
      "@type": "Article",
      "@id": "[Current_URL]#article",
      "headline": "[headline]",
      "author": { "@id": "[site-url]#organization" },
      "publisher": { "@id": "[site-url]#organization" },
      "datePublished": "[date_published]"
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[Current_URL]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[Category]", "item": "[Category_URL]" },
        { "@type": "ListItem", "position": 3, "name": "[Current Page]", "item": "[Current_URL]" }
      ]
    }
  ]
}
```

### COMPARISON Template

Same graph as BUYING-GUIDE, with no ItemList and no Product entity. The page compares and does not sell.

### FUNCTIONAL Template

**Schema Type:** WebPage + BreadcrumbList only. Cart, checkout, account and search results pages carry `noindex` and no rich schema.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "[Current_URL]#webpage",
      "url": "[Current_URL]",
      "breadcrumb": { "@id": "[Current_URL]#breadcrumb" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[Current_URL]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[Current Page]", "item": "[Current_URL]" }
      ]
    }
  ]
}
```

---

## E-Commerce Model Nuances (D2C)

| Concern | Applied |
|---------|---------|
| Brand in Product schema | Own brand only (`brand_name` = Fernhollow Tea Co.) |
| Offer schema | One Offer per product, no AggregateOffer |
| Seller property | Omitted (implied by D2C) |
| Review sourcing | First-party only. None exist yet, so no AggregateRating. |

FAQPage is not used on any template. The /shop/sencha `faq` section stays as page content with no FAQ schema.

---

## Machine Plan

This artifact carries exactly one marked machine plan block, placed after the prose and before the sources block. The block between the marker and its closing fence is the only machine-read region of this document. The prose and fenced examples above are human documentation only.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "ecommerce",
  "producer_revision": "ecommerce-schema-recommendation@1.0.2",
  "tokens": [
    "site-url",
    "current-url",
    "business-name",
    "logo-url",
    "same-as-url",
    "category",
    "category-url",
    "current-page",
    "product-url-1",
    "product-name",
    "product-description",
    "image-url-1",
    "image-url-2",
    "sku",
    "brand-name",
    "price",
    "currency-code",
    "date",
    "headline",
    "date-published"
  ],
  "templates": {
    "HOME": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]", "logo": "[logo-url]", "sameAs": ["[same-as-url]"] },
        { "@type": "WebSite", "@id": "[site-url]#website", "url": "[site-url]", "publisher": { "@id": "[site-url]#organization" }, "potentialAction": { "@type": "SearchAction", "target": { "@type": "EntryPoint", "urlTemplate": "[site-url]search?q={search_term_string}" }, "query-input": "required name=search_term_string" } },
        { "@type": "WebPage", "@id": "[site-url]#webpage", "url": "[site-url]", "isPartOf": { "@id": "[site-url]#website" }, "about": { "@id": "[site-url]#organization" }, "breadcrumb": { "@id": "[site-url]#breadcrumb" } },
        { "@type": "BreadcrumbList", "@id": "[site-url]#breadcrumb", "itemListElement": [ { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" } ] }
      ]
    },
    "PRODUCT": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "WebPage", "@id": "[Current_URL]#webpage", "url": "[Current_URL]", "mainEntity": { "@id": "[Current_URL]#product" }, "breadcrumb": { "@id": "[Current_URL]#breadcrumb" }, "publisher": { "@id": "[site-url]#organization" } },
        { "@type": "Product", "@id": "[Current_URL]#product", "name": "[product_name]", "description": "[product_description]", "image": ["[image_url_1]", "[image_url_2]"], "sku": "[sku]", "brand": { "@type": "Brand", "name": "[brand_name]" }, "offers": { "@type": "Offer", "@id": "[Current_URL]#offer", "url": "[Current_URL]", "price": "[price]", "priceCurrency": "[currency_code]", "availability": "https://schema.org/InStock", "priceValidUntil": "[date]", "itemCondition": "https://schema.org/NewCondition" } },
        { "@type": "BreadcrumbList", "@id": "[Current_URL]#breadcrumb", "itemListElement": [ { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[Category]", "item": "[Category_URL]" }, { "@type": "ListItem", "position": 3, "name": "[Current Page]", "item": "[Current_URL]" } ] }
      ]
    },
    "CATEGORY": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "CollectionPage", "@id": "[Current_URL]#webpage", "url": "[Current_URL]", "mainEntity": { "@id": "[Current_URL]#itemlist" }, "breadcrumb": { "@id": "[Current_URL]#breadcrumb" }, "publisher": { "@id": "[site-url]#organization" } },
        { "@type": "ItemList", "@id": "[Current_URL]#itemlist", "itemListElement": [ { "@type": "ListItem", "position": 1, "url": "[Product_URL_1]" } ] },
        { "@type": "BreadcrumbList", "@id": "[Current_URL]#breadcrumb", "itemListElement": [ { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[Category]", "item": "[Category_URL]" }, { "@type": "ListItem", "position": 3, "name": "[Current Page]", "item": "[Current_URL]" } ] }
      ]
    },
    "COLLECTION": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "CollectionPage", "@id": "[Current_URL]#webpage", "url": "[Current_URL]", "mainEntity": { "@id": "[Current_URL]#itemlist" }, "breadcrumb": { "@id": "[Current_URL]#breadcrumb" }, "publisher": { "@id": "[site-url]#organization" } },
        { "@type": "ItemList", "@id": "[Current_URL]#itemlist", "itemListElement": [ { "@type": "ListItem", "position": 1, "url": "[Product_URL_1]" } ] },
        { "@type": "BreadcrumbList", "@id": "[Current_URL]#breadcrumb", "itemListElement": [ { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[Category]", "item": "[Category_URL]" }, { "@type": "ListItem", "position": 3, "name": "[Current Page]", "item": "[Current_URL]" } ] }
      ]
    },
    "BUYING-GUIDE": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "WebPage", "@id": "[Current_URL]#webpage", "url": "[Current_URL]", "mainEntity": { "@id": "[Current_URL]#article" }, "breadcrumb": { "@id": "[Current_URL]#breadcrumb" } },
        { "@type": "Article", "@id": "[Current_URL]#article", "headline": "[headline]", "author": { "@id": "[site-url]#organization" }, "publisher": { "@id": "[site-url]#organization" }, "datePublished": "[date_published]" },
        { "@type": "BreadcrumbList", "@id": "[Current_URL]#breadcrumb", "itemListElement": [ { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[Category]", "item": "[Category_URL]" }, { "@type": "ListItem", "position": 3, "name": "[Current Page]", "item": "[Current_URL]" } ] }
      ]
    },
    "COMPARISON": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "WebPage", "@id": "[Current_URL]#webpage", "url": "[Current_URL]", "mainEntity": { "@id": "[Current_URL]#article" }, "breadcrumb": { "@id": "[Current_URL]#breadcrumb" } },
        { "@type": "Article", "@id": "[Current_URL]#article", "headline": "[headline]", "author": { "@id": "[site-url]#organization" }, "publisher": { "@id": "[site-url]#organization" }, "datePublished": "[date_published]" },
        { "@type": "BreadcrumbList", "@id": "[Current_URL]#breadcrumb", "itemListElement": [ { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[Category]", "item": "[Category_URL]" }, { "@type": "ListItem", "position": 3, "name": "[Current Page]", "item": "[Current_URL]" } ] }
      ]
    },
    "FUNCTIONAL": {
      "graph": [
        { "@type": "WebPage", "@id": "[Current_URL]#webpage", "url": "[Current_URL]", "breadcrumb": { "@id": "[Current_URL]#breadcrumb" } },
        { "@type": "BreadcrumbList", "@id": "[Current_URL]#breadcrumb", "itemListElement": [ { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[Current Page]", "item": "[Current_URL]" } ] }
      ]
    }
  },
  "routes": {
    "/shop/sencha": {
      "template": "CATEGORY",
      "tokens": {
        "business-name": "Fernhollow Tea Co.",
        "category": "Green Tea",
        "current-page": "Sencha"
      }
    }
  }
}
```

---

## Schema Sources

<!-- schema-sources:v1 -->
```json
{
  "routes": {
    "/shop/sencha": {
      "[site-url]#organization": { "fact": "business/info.md" },
      "[Current_URL]#webpage": { "section": "hero" },
      "[Current_URL]#itemlist": { "section": "product-card-grid" },
      "[Current_URL]#breadcrumb": { "fact": "products/departments/green-tea.md" }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** Every page includes its entities in a single `@graph`. Google cannot resolve cross-page `@id` references.
2. **Machine plan:** The `## Machine Plan` block is the only machine-read region. Its `templates.<NAME>.graph` is the entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The organization `@id` is always `[site-url]#organization`. Never change it per page.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity ordering:** The Organization comes first in the `@graph`, then the entities that reference it.
6. **Compact vs full:** Only HOME carries the full Organization (`logo`, `sameAs`). Other pages use name and url.
7. **Validation:** After substituting all tokens, JSON-encode values and validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 7 template types. 1 route bound (/shop/sencha, CATEGORY).
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values.
- **Missing values:** No business record states the domain, logo, social profiles, SKUs or product image URLs. `site-url`, `current-url`, `category-url` and `product-url-1` must come from the build. HOME and PRODUCT tokens must be filled before those templates are bound.
- **HOME SearchAction:** `{search_term_string}` matches the schema-plan token pattern. When a HOME route is bound, `verify-schema-conformance.js` will likely report it as `SCHEMA_RESIDUAL_TOKEN`. HOME is not bound in this run.
