---
created: 2026-11-24
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: ecommerce
business_type: D2C
business_schema_type: Organization
status: complete
---

# Schema Recommendations: ecommerce

> Schema patterns defined in `subroutines/planning/ecommerce-schema-recommendation.md`. See that file for the authoritative templates.

## Overview

This document provides JSON-LD structured data recommendations for each e-commerce template type. Every page carries its entities in a single `@graph` array, so all `@id` references resolve on the same page.

**Business Type:** D2C (`facts/market.yaml#ecommerce_model` = DTC)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/

| Route | Template Type | Schema |
|-------|---------------|--------|
| /shop/sencha | CATEGORY | Organization (compact), CollectionPage, ItemList, BreadcrumbList |

No other template type has a planned route. The other templates below are documented for routes added later.

---

## Self-Contained Schema Pattern

Google processes structured data page-by-page. Cross-page `@id` references are dangling pointers that Google cannot resolve. Each page includes the Organization entity alongside page-specific schemas. The `@id` stays `[site-url]#organization` on every page, and only the property depth varies (full on HOME, compact elsewhere).

---

## E-Commerce Model: D2C

- **Brand in Product:** own brand only (`[business-name]`).
- **Offer:** a single `Offer` per product.
- **Seller:** omitted (implied by the site owner).
- **Reviews:** no `aggregateRating` or `review`. No business record holds customer reviews or ratings, and the category wireframe waives its reviews section for the same reason.

---

## Schema by Template Type

### CATEGORY Template (used by /shop/sencha)

**Schema Type:** Organization (compact) + CollectionPage + ItemList + BreadcrumbList in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "[business-name]",
      "url": "[site-url]"
    },
    {
      "@type": "CollectionPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "name": "[current-page]",
      "publisher": { "@id": "[site-url]#organization" },
      "mainEntity": { "@id": "[current-url]#itemlist" },
      "breadcrumb": { "@id": "[current-url]#breadcrumb" }
    },
    {
      "@type": "ItemList",
      "@id": "[current-url]#itemlist",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "url": "[product-url-1]" },
        { "@type": "ListItem", "position": 2, "url": "[product-url-2]" }
      ]
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[category]", "item": "[category-url]" },
        { "@type": "ListItem", "position": 3, "name": "[current-page]", "item": "[current-url]" }
      ]
    }
  ]
}
```

/shop/sencha values: `[business-name]` = Fernhollow Tea Co. (`business/info.md`), `[current-page]` = Sencha, `[category]` = Green Tea (page plan `tree_parent: /shop/green-tea`, `products/departments/green-tea.md`). The ItemList carries one `ListItem` per product card shown. /shop/sencha shows one product today (Sencha 100 g, `products/sample-products/sencha-100g.md`), so it emits one item. URL tokens stay open until the site URL and product routes exist.

---

### COLLECTION Template

**Schema Type:** Same graph as CATEGORY. Used for curated or seasonal groupings.

---

### HOME Template

**Schema Type:** Organization (full) + WebSite (SearchAction) + WebPage + BreadcrumbList in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "[business-name]",
      "url": "[site-url]",
      "logo": { "@type": "ImageObject", "url": "[logo-url]" },
      "sameAs": ["[social-url-1]", "[social-url-2]"]
    },
    {
      "@type": "WebSite",
      "@id": "[site-url]#website",
      "url": "[site-url]",
      "name": "[business-name]",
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

`{search_term_string}` is the schema.org SearchAction placeholder, not a plan token. Drop the `potentialAction` if the store ships without site search.

---

### PRODUCT Template

**Schema Type:** Organization (compact) + WebPage + Product (with nested Offer) + BreadcrumbList in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "[business-name]",
      "url": "[site-url]"
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "mainEntity": { "@id": "[current-url]#product" },
      "breadcrumb": { "@id": "[current-url]#breadcrumb" }
    },
    {
      "@type": "Product",
      "@id": "[current-url]#product",
      "name": "[product-name]",
      "description": "[product-description]",
      "image": ["[image-url-1]", "[image-url-2]"],
      "sku": "[sku]",
      "brand": { "@type": "Brand", "name": "[business-name]" },
      "offers": {
        "@type": "Offer",
        "@id": "[current-url]#offer",
        "url": "[current-url]",
        "price": "[price]",
        "priceCurrency": "[currency-code]",
        "availability": "https://schema.org/InStock",
        "priceValidUntil": "[date]",
        "itemCondition": "https://schema.org/NewCondition"
      }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[category]", "item": "[category-url]" },
        { "@type": "ListItem", "position": 3, "name": "[current-page]", "item": "[current-url]" }
      ]
    }
  ]
}
```

**Product property checklist**

| Property | Status | Rule |
|----------|--------|------|
| name, description, image, sku, brand | Required | Merchant listing eligibility |
| offers.price, offers.priceCurrency, offers.availability | Required | Merchant listing eligibility |
| aggregateRating, review | Omitted | Add only when real customer reviews exist |
| gtin, mpn | Omitted | Add only when the product record holds manufacturer IDs |
| color, size | Omitted | Add only when variant attributes are shown |

---

### BUYING-GUIDE Template

**Schema Type:** Organization (compact) + Article + WebPage + ItemList + BreadcrumbList in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "[business-name]",
      "url": "[site-url]"
    },
    {
      "@type": "Article",
      "@id": "[current-url]#article",
      "headline": "[headline]",
      "author": { "@id": "[site-url]#organization" },
      "publisher": { "@id": "[site-url]#organization" },
      "datePublished": "[date-published]",
      "mainEntityOfPage": { "@id": "[current-url]#webpage" }
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "breadcrumb": { "@id": "[current-url]#breadcrumb" }
    },
    {
      "@type": "ItemList",
      "@id": "[current-url]#itemlist",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "url": "[product-url-1]" },
        { "@type": "ListItem", "position": 2, "url": "[product-url-2]" }
      ]
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[category]", "item": "[category-url]" },
        { "@type": "ListItem", "position": 3, "name": "[current-page]", "item": "[current-url]" }
      ]
    }
  ]
}
```

The ItemList is for products recommended inside the guide. Drop it on a guide that recommends none.

---

### COMPARISON Template

**Schema Type:** Organization (compact) + Article + WebPage + BreadcrumbList in `@graph`. No Product schema: the page compares and does not sell.

Same graph as BUYING-GUIDE without the ItemList.

---

### FUNCTIONAL Template

**Schema Type:** WebPage + BreadcrumbList. Cart, checkout, account and search results pages carry `noindex` and no rich schema.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "breadcrumb": { "@id": "[current-url]#breadcrumb" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[current-page]", "item": "[current-url]" }
      ]
    }
  ]
}
```

---

## Machine Plan

This artifact carries exactly one marked machine plan block, placed after the prose and before the sources block. The block between the marker and its closing fence is the only machine-read region of this document. Prose and the fenced examples above are human documentation only.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "ecommerce",
  "producer_revision": "ecommerce-schema-recommendation@1.0.2",
  "tokens": ["site-url", "current-url", "business-name", "current-page", "category", "category-url", "product-url-1", "product-url-2", "logo-url", "social-url-1", "social-url-2", "product-name", "product-description", "image-url-1", "image-url-2", "sku", "price", "currency-code", "date", "headline", "date-published"],
  "templates": {
    "HOME": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]", "logo": {"@type": "ImageObject", "url": "[logo-url]"}, "sameAs": ["[social-url-1]", "[social-url-2]"]},
        {"@type": "WebSite", "@id": "[site-url]#website", "url": "[site-url]", "name": "[business-name]", "publisher": {"@id": "[site-url]#organization"}, "potentialAction": {"@type": "SearchAction", "target": {"@type": "EntryPoint", "urlTemplate": "[site-url]search?q={search_term_string}"}, "query-input": "required name=search_term_string"}},
        {"@type": "WebPage", "@id": "[site-url]#webpage", "url": "[site-url]", "isPartOf": {"@id": "[site-url]#website"}, "about": {"@id": "[site-url]#organization"}, "breadcrumb": {"@id": "[site-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[site-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}]}
      ]
    },
    "PRODUCT": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": {"@id": "[current-url]#product"}, "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "Product", "@id": "[current-url]#product", "name": "[product-name]", "description": "[product-description]", "image": ["[image-url-1]", "[image-url-2]"], "sku": "[sku]", "brand": {"@type": "Brand", "name": "[business-name]"}, "offers": {"@type": "Offer", "@id": "[current-url]#offer", "url": "[current-url]", "price": "[price]", "priceCurrency": "[currency-code]", "availability": "https://schema.org/InStock", "priceValidUntil": "[date]", "itemCondition": "https://schema.org/NewCondition"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[category]", "item": "[category-url]"}, {"@type": "ListItem", "position": 3, "name": "[current-page]", "item": "[current-url]"}]}
      ]
    },
    "CATEGORY": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "CollectionPage", "@id": "[current-url]#webpage", "url": "[current-url]", "name": "[current-page]", "publisher": {"@id": "[site-url]#organization"}, "mainEntity": {"@id": "[current-url]#itemlist"}, "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "ItemList", "@id": "[current-url]#itemlist", "itemListElement": [{"@type": "ListItem", "position": 1, "url": "[product-url-1]"}, {"@type": "ListItem", "position": 2, "url": "[product-url-2]"}]},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[category]", "item": "[category-url]"}, {"@type": "ListItem", "position": 3, "name": "[current-page]", "item": "[current-url]"}]}
      ]
    },
    "COLLECTION": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "CollectionPage", "@id": "[current-url]#webpage", "url": "[current-url]", "name": "[current-page]", "publisher": {"@id": "[site-url]#organization"}, "mainEntity": {"@id": "[current-url]#itemlist"}, "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "ItemList", "@id": "[current-url]#itemlist", "itemListElement": [{"@type": "ListItem", "position": 1, "url": "[product-url-1]"}, {"@type": "ListItem", "position": 2, "url": "[product-url-2]"}]},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[category]", "item": "[category-url]"}, {"@type": "ListItem", "position": 3, "name": "[current-page]", "item": "[current-url]"}]}
      ]
    },
    "BUYING-GUIDE": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "Article", "@id": "[current-url]#article", "headline": "[headline]", "author": {"@id": "[site-url]#organization"}, "publisher": {"@id": "[site-url]#organization"}, "datePublished": "[date-published]", "mainEntityOfPage": {"@id": "[current-url]#webpage"}},
        {"@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "ItemList", "@id": "[current-url]#itemlist", "itemListElement": [{"@type": "ListItem", "position": 1, "url": "[product-url-1]"}, {"@type": "ListItem", "position": 2, "url": "[product-url-2]"}]},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[category]", "item": "[category-url]"}, {"@type": "ListItem", "position": 3, "name": "[current-page]", "item": "[current-url]"}]}
      ]
    },
    "COMPARISON": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "Article", "@id": "[current-url]#article", "headline": "[headline]", "author": {"@id": "[site-url]#organization"}, "publisher": {"@id": "[site-url]#organization"}, "datePublished": "[date-published]", "mainEntityOfPage": {"@id": "[current-url]#webpage"}},
        {"@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[category]", "item": "[category-url]"}, {"@type": "ListItem", "position": 3, "name": "[current-page]", "item": "[current-url]"}]}
      ]
    },
    "FUNCTIONAL": {
      "graph": [
        {"@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[current-page]", "item": "[current-url]"}]}
      ]
    }
  },
  "routes": {
    "/shop/sencha": {"template": "CATEGORY", "tokens": {"business-name": "Fernhollow Tea Co.", "current-page": "Sencha", "category": "Green Tea"}}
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
      "[current-url]#webpage": { "section": "hero" },
      "[current-url]#itemlist": { "section": "product-card-grid" },
      "[current-url]#breadcrumb": { "fact": "products/departments/green-tea.md" }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** Every indexable page includes the Organization entity and page-specific schema in one `@graph`.
2. **Machine plan:** `templates.<NAME>.graph` is the entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The Organization `@id` is always `[site-url]#organization`. `[site-url]` is the homepage base URL with a trailing slash.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity ordering:** Organization first, then the entities that reference it.
6. **Validation:** After substituting tokens, JSON-encode values and validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for all seven e-commerce template types. One route (/shop/sencha, CATEGORY) is bound.
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values.
- **Notes:**
  - No FAQPage on /shop/sencha even though it has a `faq` section. FAQ rich results stopped in 2026-05.
  - The breadcrumb parent /shop/green-tea comes from the page plan `tree_parent` but is not itself a planned route. Confirm it will exist before linking it.
  - No business record gives the site URL or product page routes, so `site-url`, `current-url`, `category-url` and `product-url-*` stay open for the build to fill.
