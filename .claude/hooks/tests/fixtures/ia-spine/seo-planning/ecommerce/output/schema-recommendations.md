---
created: 2026-11-17
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: ecommerce
business_type: D2C
business_schema_type: Organization
status: complete
---

# Schema Recommendations: ecommerce

> Schema patterns defined in `subroutines/planning/ecommerce-schema-recommendation.md` (version 1.0.2).

## Overview

JSON-LD recommendations for each e-commerce template type. Every page carries its entities in one `@graph` array, and every `@id` reference resolves on the same page.

**Business:** Fernhollow Tea Co. (`business/info.md`)
**Business Type:** D2C (`facts/market.yaml#ecommerce_model` = DTC)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/

## Planned Routes

| Route | Template Type | Schema |
|-------|---------------|--------|
| /shop/sencha | CATEGORY | Organization (compact), ItemList, CollectionPage, BreadcrumbList |

The page plan holds one route. The other template types below are documented for completeness and bind no route.

---

## Self-Contained Schema Pattern

Google reads structured data page by page, so a cross-page `@id` reference cannot resolve. Each page includes the Organization entity in its own `@graph`. The `@id` stays `[site-url]#organization` on every page. Only the property depth changes: full on HOME, compact (name, url) elsewhere.

Tokens: `[site-url]` is the homepage base URL with a trailing slash. `[current-url]` is the page's own absolute URL.

---

## Schema by Template Type

### CATEGORY Template (bound: /shop/sencha)

**Schema Type:** Organization (compact) + ItemList + CollectionPage + BreadcrumbList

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
      "@type": "ItemList",
      "@id": "[current-url]#itemlist",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "url": "[product-url-1]" }
      ]
    },
    {
      "@type": "CollectionPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "mainEntity": { "@id": "[current-url]#itemlist" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }
      ]
    }
  ]
}
```

ItemList carries one `ListItem` per product shown in the `product-card-grid` section, numbered from 1. The catalog holds one sencha product today (Sencha 100 g, `products/sample-products/sencha-100g.md`), so the template shows one item. No Product entity on this page: Product schema belongs on the product's own page.

### COLLECTION Template

Same graph as CATEGORY. Used for curated or seasonal groupings.

### HOME Template

**Schema Type:** Organization (full) + WebSite (SearchAction) + WebPage + BreadcrumbList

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
      "sameAs": ["[social-profile-url]"]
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
      "about": { "@id": "[site-url]#organization" }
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

`{search_term_string}` is the SearchAction placeholder that search engines fill. It is not a build token and must stay as written.

### PRODUCT Template

**Schema Type:** Organization (compact) + Product (with nested Offer) + WebPage + BreadcrumbList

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
      "@type": "Product",
      "@id": "[current-url]#product",
      "name": "[product-name]",
      "description": "[product-description]",
      "image": ["[image-url-1]", "[image-url-2]"],
      "sku": "[sku]",
      "brand": { "@type": "Brand", "name": "[brand-name]" },
      "offers": {
        "@type": "Offer",
        "@id": "[current-url]#offer",
        "url": "[current-url]",
        "price": "[price]",
        "priceCurrency": "[currency-code]",
        "availability": "https://schema.org/InStock",
        "priceValidUntil": "[price-valid-until]",
        "itemCondition": "https://schema.org/NewCondition"
      }
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "mainEntity": { "@id": "[current-url]#product" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[category-name]", "item": "[category-url]" },
        { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[current-url]" }
      ]
    }
  ]
}
```

**Required Product properties:** name, description, image, sku, brand, offers (price, priceCurrency, availability).

**Conditional properties (not in the template):**

| Property | Include when | Status for this store |
|----------|--------------|-----------------------|
| `aggregateRating` | Product has customer reviews | Omitted. The business records hold no reviews, and the wireframes waive the reviews section for that reason. |
| `review` | Individual reviews are displayed | Omitted for the same reason. |
| `gtin`, `mpn` | Product has manufacturer IDs | Omitted. No IDs in the product records. |
| `color`, `size` | Variant attributes are visible | Omitted. |

**D2C model:** one `Offer` per product, `brand` is the store's own brand, no `seller` property.

### BUYING-GUIDE Template

**Schema Type:** Organization (compact) + Article + WebPage + ItemList + BreadcrumbList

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
      "author": { "@type": "Person", "name": "[author-name]" },
      "datePublished": "[date-published]",
      "publisher": { "@id": "[site-url]#organization" }
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "mainEntity": { "@id": "[current-url]#article" }
    },
    {
      "@type": "ItemList",
      "@id": "[current-url]#itemlist",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "url": "[product-url-1]" }
      ]
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }
      ]
    }
  ]
}
```

### COMPARISON Template

**Schema Type:** Organization (compact) + Article + WebPage + BreadcrumbList. No Product schema: the page compares and does not sell.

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
      "author": { "@type": "Person", "name": "[author-name]" },
      "datePublished": "[date-published]",
      "publisher": { "@id": "[site-url]#organization" }
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "mainEntity": { "@id": "[current-url]#article" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }
      ]
    }
  ]
}
```

### FUNCTIONAL Template

**Schema Type:** WebPage + BreadcrumbList only. Cart, checkout, account and search results get `<meta name="robots" content="noindex">` and no rich schema.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]"
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }
      ]
    }
  ]
}
```

FAQPage is not used on any template. FAQ rich results stopped in 2026-05, so the `faq` section on /shop/sencha gets no FAQ schema.

---

## Machine Plan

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
    "social-profile-url",
    "page-name",
    "category-name",
    "category-url",
    "product-url-1",
    "product-name",
    "product-description",
    "image-url-1",
    "image-url-2",
    "sku",
    "brand-name",
    "price",
    "currency-code",
    "price-valid-until",
    "headline",
    "author-name",
    "date-published"
  ],
  "templates": {
    "HOME": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]", "logo": { "@type": "ImageObject", "url": "[logo-url]" }, "sameAs": ["[social-profile-url]"] },
        { "@type": "WebSite", "@id": "[site-url]#website", "url": "[site-url]", "name": "[business-name]", "publisher": { "@id": "[site-url]#organization" }, "potentialAction": { "@type": "SearchAction", "target": { "@type": "EntryPoint", "urlTemplate": "[site-url]search?q={search_term_string}" }, "query-input": "required name=search_term_string" } },
        { "@type": "WebPage", "@id": "[site-url]#webpage", "url": "[site-url]", "isPartOf": { "@id": "[site-url]#website" }, "about": { "@id": "[site-url]#organization" } },
        { "@type": "BreadcrumbList", "@id": "[site-url]#breadcrumb", "itemListElement": [{ "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }] }
      ]
    },
    "PRODUCT": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "Product", "@id": "[current-url]#product", "name": "[product-name]", "description": "[product-description]", "image": ["[image-url-1]", "[image-url-2]"], "sku": "[sku]", "brand": { "@type": "Brand", "name": "[brand-name]" }, "offers": { "@type": "Offer", "@id": "[current-url]#offer", "url": "[current-url]", "price": "[price]", "priceCurrency": "[currency-code]", "availability": "https://schema.org/InStock", "priceValidUntil": "[price-valid-until]", "itemCondition": "https://schema.org/NewCondition" } },
        { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": { "@id": "[current-url]#product" } },
        { "@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{ "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[category-name]", "item": "[category-url]" }, { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[current-url]" }] }
      ]
    },
    "CATEGORY": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "ItemList", "@id": "[current-url]#itemlist", "itemListElement": [{ "@type": "ListItem", "position": 1, "url": "[product-url-1]" }] },
        { "@type": "CollectionPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": { "@id": "[current-url]#itemlist" } },
        { "@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{ "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }] }
      ]
    },
    "COLLECTION": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "ItemList", "@id": "[current-url]#itemlist", "itemListElement": [{ "@type": "ListItem", "position": 1, "url": "[product-url-1]" }] },
        { "@type": "CollectionPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": { "@id": "[current-url]#itemlist" } },
        { "@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{ "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }] }
      ]
    },
    "BUYING-GUIDE": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "Article", "@id": "[current-url]#article", "headline": "[headline]", "author": { "@type": "Person", "name": "[author-name]" }, "datePublished": "[date-published]", "publisher": { "@id": "[site-url]#organization" } },
        { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": { "@id": "[current-url]#article" } },
        { "@type": "ItemList", "@id": "[current-url]#itemlist", "itemListElement": [{ "@type": "ListItem", "position": 1, "url": "[product-url-1]" }] },
        { "@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{ "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }] }
      ]
    },
    "COMPARISON": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "Article", "@id": "[current-url]#article", "headline": "[headline]", "author": { "@type": "Person", "name": "[author-name]" }, "datePublished": "[date-published]", "publisher": { "@id": "[site-url]#organization" } },
        { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": { "@id": "[current-url]#article" } },
        { "@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{ "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }] }
      ]
    },
    "FUNCTIONAL": {
      "graph": [
        { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]" },
        { "@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{ "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }] }
      ]
    }
  },
  "routes": {
    "/shop/sencha": { "template": "CATEGORY", "tokens": { "business-name": "Fernhollow Tea Co.", "page-name": "Sencha" } }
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
      "[current-url]#itemlist": { "section": "product-card-grid" },
      "[current-url]#webpage": { "section": "hero" },
      "[current-url]#breadcrumb": { "fact": "products/departments/green-tea.md" }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** Every page carries the Organization entity and its page entities in one `@graph`.
2. **Machine plan:** The `## Machine Plan` block is the only machine-read region. Its `templates.<NAME>.graph` is the entity array emitted for routes bound to that template.
3. **Consistent @id:** Organization `@id` is always `[site-url]#organization`.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity ordering:** Organization first, then the entities that reference it.
6. **Validation:** After token substitution, JSON-encode values and check with `JSON.parse()` and the [Google Rich Results Test](https://search.google.com/test/rich-results) or the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 7 template types, 1 bound route
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Unresolved tokens for /shop/sencha:** `site-url` and `current-url` (no domain in the business records) and `product-url-1` (the page plan has no PRODUCT route for Sencha 100 g). The build must supply them.
