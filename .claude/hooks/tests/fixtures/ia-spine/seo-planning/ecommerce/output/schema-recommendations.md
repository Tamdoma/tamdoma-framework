---
created: 2026-11-25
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

JSON-LD recommendations for each ecommerce template type. Every page carries its entities in one `@graph` array, so every `@id` reference resolves on the same page.

**Business:** Fernhollow Tea Co., online loose-leaf tea shop (`business/info.md`)
**Business Type:** D2C (`facts/market.yaml#ecommerce_model` is `DTC`)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/

**Planned pages:** 1. `/shop/sencha` binds the CATEGORY template (route view `template_type: CATEGORY`, stem `category`). The other template types are documented for pages the plan adds later. No current route binds them.

**Token convention:** `[site-url]` is the homepage URL with a trailing slash. `[current-url]` is the absolute URL of the page being rendered. The organization `@id` is always `[site-url]#organization`.

---

## Self-Contained Schema Pattern

Google reads structured data page by page. A cross-page `@id` reference cannot be resolved. Each page therefore includes the Organization entity in its own `@graph` (full on HOME, compact elsewhere) with the same `@id` on every page. FUNCTIONAL pages are the exception: they are noindex and carry WebPage and BreadcrumbList only.

---

## Schema by Template Type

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
        "target": "[site-url]search?q={search_term_string}",
        "query-input": "required name=search_term_string"
      }
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "isPartOf": { "@id": "[site-url]#website" },
      "breadcrumb": { "@id": "[current-url]#breadcrumb" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }
      ]
    }
  ]
}
```

---

### PRODUCT Template

**Schema Type:** Organization (compact) + WebPage + BreadcrumbList + Product with nested Offer

D2C model: `brand` is the store's own brand, one `Offer` per product, no `seller`. `aggregateRating` and `review` stay out until the business records hold customer reviews. None exist today (the category wireframe waived "Customer reviews" for the same reason). Add `gtin`/`mpn` only when a product record carries them.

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
      "publisher": { "@id": "[site-url]#organization" },
      "breadcrumb": { "@id": "[current-url]#breadcrumb" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[category-name]", "item": "[category-url]" },
        { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[current-url]" }
      ]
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
    }
  ]
}
```

---

### CATEGORY Template

**Schema Type:** Organization (compact) + CollectionPage + BreadcrumbList + ItemList

Bound by `/shop/sencha`. Values for that route:

- Breadcrumb: Home > Green Tea (`/shop/green-tea`, the page plan `tree_parent`) > Sencha. Green tea as the department comes from `products/departments/green-tea.md`.
- ItemList: one `ListItem` per product shown in the `product-card-grid` section. Today that is Sencha 100 g only (`products/sample-products/sencha-100g.md`), so the rendered list has one item. The second item below is the template pattern, not a second product.
- `[product-url-1]` and `[category-url]` stay unset until the product route and domain exist.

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
      "mainEntity": { "@id": "[current-url]#itemlist" },
      "publisher": { "@id": "[site-url]#organization" },
      "breadcrumb": { "@id": "[current-url]#breadcrumb" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[category-name]", "item": "[category-url]" },
        { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[current-url]" }
      ]
    },
    {
      "@type": "ItemList",
      "@id": "[current-url]#itemlist",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "url": "[product-url-1]" },
        { "@type": "ListItem", "position": 2, "url": "[product-url-2]" }
      ]
    }
  ]
}
```

---

### COLLECTION Template

**Schema Type:** Same graph as CATEGORY, used for curated or seasonal groupings.

---

### BUYING-GUIDE Template

**Schema Type:** Organization (compact) + WebPage + BreadcrumbList + Article

The optional ItemList for embedded product picks is left out. Add it only when a guide actually lists products.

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
      "mainEntity": { "@id": "[current-url]#article" },
      "breadcrumb": { "@id": "[current-url]#breadcrumb" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }
      ]
    },
    {
      "@type": "Article",
      "@id": "[current-url]#article",
      "headline": "[headline]",
      "author": { "@type": "Person", "name": "[author-name]" },
      "datePublished": "[date-published]",
      "publisher": { "@id": "[site-url]#organization" }
    }
  ]
}
```

---

### COMPARISON Template

**Schema Type:** Same graph as BUYING-GUIDE. No Product schema: the page compares and does not sell.

---

### FUNCTIONAL Template

**Schema Type:** WebPage + BreadcrumbList only. Cart, checkout, account and search results pages are `noindex`.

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
        { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }
      ]
    }
  ]
}
```

FAQPage is not used on any template. FAQ rich results stopped in 2026-05, so the `faq` section on `/shop/sencha` stays plain HTML.

---

## Machine Plan

The block below is the only machine-read region of this document. The fenced examples above are human documentation.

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
    "category-name",
    "category-url",
    "page-name",
    "product-name",
    "product-description",
    "image-url-1",
    "image-url-2",
    "sku",
    "brand-name",
    "price",
    "currency-code",
    "price-valid-until",
    "product-url-1",
    "product-url-2",
    "headline",
    "author-name",
    "date-published"
  ],
  "templates": {
    "HOME": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]", "logo": "[logo-url]", "sameAs": ["[same-as-url]"]},
        {"@type": "WebSite", "@id": "[site-url]#website", "url": "[site-url]", "name": "[business-name]", "publisher": {"@id": "[site-url]#organization"}, "potentialAction": {"@type": "SearchAction", "target": "[site-url]search?q={search_term_string}", "query-input": "required name=search_term_string"}},
        {"@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "isPartOf": {"@id": "[site-url]#website"}, "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}]}
      ]
    },
    "PRODUCT": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": {"@id": "[current-url]#product"}, "publisher": {"@id": "[site-url]#organization"}, "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[category-name]", "item": "[category-url]"}, {"@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[current-url]"}]},
        {"@type": "Product", "@id": "[current-url]#product", "name": "[product-name]", "description": "[product-description]", "image": ["[image-url-1]", "[image-url-2]"], "sku": "[sku]", "brand": {"@type": "Brand", "name": "[brand-name]"}, "offers": {"@type": "Offer", "@id": "[current-url]#offer", "url": "[current-url]", "price": "[price]", "priceCurrency": "[currency-code]", "availability": "https://schema.org/InStock", "priceValidUntil": "[price-valid-until]", "itemCondition": "https://schema.org/NewCondition"}}
      ]
    },
    "CATEGORY": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "CollectionPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": {"@id": "[current-url]#itemlist"}, "publisher": {"@id": "[site-url]#organization"}, "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[category-name]", "item": "[category-url]"}, {"@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[current-url]"}]},
        {"@type": "ItemList", "@id": "[current-url]#itemlist", "itemListElement": [{"@type": "ListItem", "position": 1, "url": "[product-url-1]"}, {"@type": "ListItem", "position": 2, "url": "[product-url-2]"}]}
      ]
    },
    "COLLECTION": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "CollectionPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": {"@id": "[current-url]#itemlist"}, "publisher": {"@id": "[site-url]#organization"}, "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[category-name]", "item": "[category-url]"}, {"@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[current-url]"}]},
        {"@type": "ItemList", "@id": "[current-url]#itemlist", "itemListElement": [{"@type": "ListItem", "position": 1, "url": "[product-url-1]"}, {"@type": "ListItem", "position": 2, "url": "[product-url-2]"}]}
      ]
    },
    "BUYING-GUIDE": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": {"@id": "[current-url]#article"}, "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]"}]},
        {"@type": "Article", "@id": "[current-url]#article", "headline": "[headline]", "author": {"@type": "Person", "name": "[author-name]"}, "datePublished": "[date-published]", "publisher": {"@id": "[site-url]#organization"}}
      ]
    },
    "COMPARISON": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": {"@id": "[current-url]#article"}, "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]"}]},
        {"@type": "Article", "@id": "[current-url]#article", "headline": "[headline]", "author": {"@type": "Person", "name": "[author-name]"}, "datePublished": "[date-published]", "publisher": {"@id": "[site-url]#organization"}}
      ]
    },
    "FUNCTIONAL": {
      "graph": [
        {"@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]"}]}
      ]
    }
  },
  "routes": {
    "/shop/sencha": {"template": "CATEGORY", "tokens": {"business-name": "Fernhollow Tea Co.", "category-name": "Green Tea", "page-name": "Sencha"}}
  }
}
```

---

## Schema Sources

Each top-level entity of the route's bound template is tied to a section of that route or a business record.

<!-- schema-sources:v1 -->
```json
{
  "routes": {
    "/shop/sencha": {
      "[site-url]#organization": { "fact": "business/info.md" },
      "[current-url]#webpage": { "section": "hero" },
      "[current-url]#breadcrumb": { "fact": "products/departments/green-tea.md" },
      "[current-url]#itemlist": { "section": "product-card-grid" }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** Every page holds all its entities in a single `@graph`. Google cannot resolve cross-page `@id` references.
2. **Machine plan:** `templates.<NAME>.graph` in the Machine Plan block is the entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The organization `@id` is `[site-url]#organization` on every page.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity ordering:** Organization first, then the entities that reference it.
6. **Product price:** fill `price` and `priceCurrency` from the product record (Sencha 100 g is 14.00 USD in `products/sample-products/sencha-100g.md`). Prices are in US dollars per `facts/trust.yaml#pricing_stance`.
7. **Validation:** After substituting all tokens, JSON-encode values and validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 7 ecommerce template types, 1 bound route
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Notes:** Organization is the business type because the shop is online-only with no physical location in any business record. `site-url`, `logo-url`, `same-as-url`, `category-url` and product URLs are unset because no business record holds a domain, logo or social profile.
