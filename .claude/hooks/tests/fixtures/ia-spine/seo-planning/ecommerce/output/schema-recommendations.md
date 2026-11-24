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

> Schema patterns defined in `subroutines/planning/ecommerce-schema-recommendation.md`.

## Overview

JSON-LD recommendations for each e-commerce template type. Every page carries its entities in one `@graph` array, so every `@id` reference resolves on the same page.

**Business:** Fernhollow Tea Co., online loose-leaf tea shop (`business/info.md`)
**Business Type:** D2C (`facts/market.yaml#ecommerce_model`)
**Root entity:** `Organization`. The shop is online only, so no LocalBusiness subtype applies.
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/

| Route | Template | Entities |
|-------|----------|----------|
| /shop/sencha | CATEGORY | Organization (compact), CollectionPage, ItemList, BreadcrumbList |

---

## Self-Contained Schema Pattern

Google reads structured data page by page. Each page includes the organization entity next to its own entities. The organization `@id` stays `[site-url]#organization` on every page. Only its depth changes: full on HOME, compact elsewhere.

---

## Schema by Template Type

### CATEGORY Template (bound: /shop/sencha)

**Schema Type:** Organization (compact) + CollectionPage + ItemList + BreadcrumbList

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
      "name": "[page-name]",
      "publisher": { "@id": "[site-url]#organization" },
      "mainEntity": { "@id": "[current-url]#itemlist" },
      "breadcrumb": { "@id": "[current-url]#breadcrumb" }
    },
    {
      "@type": "ItemList",
      "@id": "[current-url]#itemlist",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "url": "[product-url]" }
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

- `ItemList` holds one `ListItem` per product in the `product-card-grid` section. For /shop/sencha that is exactly one product, Sencha 100 g (`products/sample-products/sencha-100g.md`). The page plan has no product route, so `[product-url]` stays a token until the product URL exists.
- The breadcrumb has two levels. The page plan's `tree_parent` is `/shop/green-tea`, but that route is not in the page plan, so it is left out to avoid a link to a page that does not exist. Add it as position 2 if that page is planned later.

### COLLECTION Template

Same graph as CATEGORY. Used for curated or seasonal groupings.

### PRODUCT Template

**Schema Type:** Organization (compact) + WebPage + Product (with nested Offer) + BreadcrumbList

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
      "name": "[page-name]",
      "publisher": { "@id": "[site-url]#organization" },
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
      "brand": { "@type": "Brand", "name": "[brand-name]" },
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
        { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[current-url]" }
      ]
    }
  ]
}
```

- D2C model: own brand only, a single `Offer`, no `seller`.
- `aggregateRating` and `review` are left out. No business record holds customer reviews (the wireframe waives `product-reviews` for the same reason). Add them only when real reviews exist.
- `gtin`/`mpn` are left out. No record holds manufacturer IDs.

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
      "logo": "[logo-url]",
      "sameAs": ["[same-as-url]"]
    },
    {
      "@type": "WebSite",
      "@id": "[site-url]#website",
      "url": "[site-url]",
      "name": "[business-name]",
      "publisher": { "@id": "[site-url]#organization" },
      "potentialAction": {
        "@type": "SearchAction",
        "target": "[site-url]/search?q={search_term_string}",
        "query-input": "required name=search_term_string"
      }
    },
    {
      "@type": "WebPage",
      "@id": "[site-url]#webpage",
      "url": "[site-url]",
      "name": "[page-name]",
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

- `{search_term_string}` is the schema.org SearchAction variable, written literally. It is not a substitution token.
- No business record holds a logo or social profiles yet. The HOME template is not bound to any route in this page plan.

### BUYING-GUIDE Template

**Schema Type:** Organization (compact) + WebPage + Article + BreadcrumbList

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
      "name": "[page-name]",
      "breadcrumb": { "@id": "[current-url]#breadcrumb" }
    },
    {
      "@type": "Article",
      "@id": "[current-url]#article",
      "headline": "[headline]",
      "author": { "@type": "Person", "name": "[author-name]" },
      "datePublished": "[date-published]",
      "publisher": { "@id": "[site-url]#organization" },
      "mainEntityOfPage": { "@id": "[current-url]#webpage" }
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

- Add an `ItemList` (`[current-url]#itemlist`, same shape as CATEGORY) only when the guide embeds product picks.

### COMPARISON Template

Same graph as BUYING-GUIDE without the optional `ItemList`. No `Product` schema: the page compares and does not sell.

### FUNCTIONAL Template

**Schema Type:** WebPage + BreadcrumbList. Cart, checkout, account and search results carry `noindex` and no rich schema.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "name": "[page-name]",
      "breadcrumb": { "@id": "[current-url]#breadcrumb" }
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

---

## Product Property Checklist

| Property | Status |
|----------|--------|
| name, description, image, sku, brand, offers | Required |
| offers.price, offers.priceCurrency, offers.availability | Required |
| aggregateRating, review | Conditional: only with real reviews. None exist now. |
| gtin, mpn | Conditional: only with manufacturer IDs. None exist now. |
| color, size | Conditional: only when variant attributes are visible |

FAQPage is not used. FAQ rich results stopped in 2026-05. The /shop/sencha `faq` section stays plain HTML.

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
    "page-name",
    "product-url",
    "product-name",
    "product-description",
    "image-url-1",
    "image-url-2",
    "sku",
    "brand-name",
    "price",
    "currency-code",
    "date",
    "category",
    "category-url",
    "logo-url",
    "same-as-url",
    "headline",
    "author-name",
    "date-published"
  ],
  "templates": {
    "HOME": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]", "logo": "[logo-url]", "sameAs": ["[same-as-url]"] },
        { "@type": "WebSite", "@id": "[site-url]#website", "url": "[site-url]", "name": "[business-name]", "publisher": { "@id": "[site-url]#organization" }, "potentialAction": { "@type": "SearchAction", "target": "[site-url]/search?q={search_term_string}", "query-input": "required name=search_term_string" } },
        { "@type": "WebPage", "@id": "[site-url]#webpage", "url": "[site-url]", "name": "[page-name]", "isPartOf": { "@id": "[site-url]#website" }, "about": { "@id": "[site-url]#organization" }, "breadcrumb": { "@id": "[site-url]#breadcrumb" } },
        { "@type": "BreadcrumbList", "@id": "[site-url]#breadcrumb", "itemListElement": [ { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" } ] }
      ]
    },
    "PRODUCT": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "name": "[page-name]", "publisher": { "@id": "[site-url]#organization" }, "mainEntity": { "@id": "[current-url]#product" }, "breadcrumb": { "@id": "[current-url]#breadcrumb" } },
        { "@type": "Product", "@id": "[current-url]#product", "name": "[product-name]", "description": "[product-description]", "image": ["[image-url-1]", "[image-url-2]"], "sku": "[sku]", "brand": { "@type": "Brand", "name": "[brand-name]" }, "offers": { "@type": "Offer", "@id": "[current-url]#offer", "url": "[current-url]", "price": "[price]", "priceCurrency": "[currency-code]", "availability": "https://schema.org/InStock", "priceValidUntil": "[date]", "itemCondition": "https://schema.org/NewCondition" } },
        { "@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [ { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[category]", "item": "[category-url]" }, { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[current-url]" } ] }
      ]
    },
    "CATEGORY": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "CollectionPage", "@id": "[current-url]#webpage", "url": "[current-url]", "name": "[page-name]", "publisher": { "@id": "[site-url]#organization" }, "mainEntity": { "@id": "[current-url]#itemlist" }, "breadcrumb": { "@id": "[current-url]#breadcrumb" } },
        { "@type": "ItemList", "@id": "[current-url]#itemlist", "itemListElement": [ { "@type": "ListItem", "position": 1, "url": "[product-url]" } ] },
        { "@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [ { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" } ] }
      ]
    },
    "COLLECTION": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "CollectionPage", "@id": "[current-url]#webpage", "url": "[current-url]", "name": "[page-name]", "publisher": { "@id": "[site-url]#organization" }, "mainEntity": { "@id": "[current-url]#itemlist" }, "breadcrumb": { "@id": "[current-url]#breadcrumb" } },
        { "@type": "ItemList", "@id": "[current-url]#itemlist", "itemListElement": [ { "@type": "ListItem", "position": 1, "url": "[product-url]" } ] },
        { "@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [ { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" } ] }
      ]
    },
    "BUYING-GUIDE": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "name": "[page-name]", "breadcrumb": { "@id": "[current-url]#breadcrumb" } },
        { "@type": "Article", "@id": "[current-url]#article", "headline": "[headline]", "author": { "@type": "Person", "name": "[author-name]" }, "datePublished": "[date-published]", "publisher": { "@id": "[site-url]#organization" }, "mainEntityOfPage": { "@id": "[current-url]#webpage" } },
        { "@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [ { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" } ] }
      ]
    },
    "COMPARISON": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "name": "[page-name]", "breadcrumb": { "@id": "[current-url]#breadcrumb" } },
        { "@type": "Article", "@id": "[current-url]#article", "headline": "[headline]", "author": { "@type": "Person", "name": "[author-name]" }, "datePublished": "[date-published]", "publisher": { "@id": "[site-url]#organization" }, "mainEntityOfPage": { "@id": "[current-url]#webpage" } },
        { "@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [ { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" } ] }
      ]
    },
    "FUNCTIONAL": {
      "graph": [
        { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "name": "[page-name]", "breadcrumb": { "@id": "[current-url]#breadcrumb" } },
        { "@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [ { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }, { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" } ] }
      ]
    }
  },
  "routes": {
    "/shop/sencha": {
      "template": "CATEGORY",
      "tokens": {
        "business-name": "Fernhollow Tea Co.",
        "page-name": "Sencha"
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
      "[current-url]#webpage": { "section": "hero" },
      "[current-url]#itemlist": { "section": "product-card-grid" },
      "[current-url]#breadcrumb": { "section": "hero" }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** Every page keeps all its entities in one `@graph`. No cross-page `@id` references.
2. **Machine plan:** The `## Machine Plan` block is the only machine-read region. Its `templates.<NAME>.graph` is the entity array emitted for routes bound to that template.
3. **Consistent @id:** The organization `@id` is always `[site-url]#organization`.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity order:** Organization first, then the entities that reference it.
6. **Validation:** After substituting tokens, JSON-encode values and check with the [Google Rich Results Test](https://search.google.com/test/rich-results) or the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 7 template types, 1 bound route
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Open tokens for /shop/sencha:** `site-url` and `current-url` (no domain in the records), `product-url` (no product route in the page plan)
