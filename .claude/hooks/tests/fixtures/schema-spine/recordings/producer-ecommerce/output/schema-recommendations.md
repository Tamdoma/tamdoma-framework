---
created: 2026-10-08
skill: test-audit-technical-seo
mode: planning
version: 2.1.0
project: spine-ecommerce
business_type: D2C
business_schema_type: Organization
ecommerce_model: D2C
status: complete
---

# Schema Recommendations: spine-ecommerce

> Schema patterns defined in `subroutines/planning/ecommerce-schema-recommendation.md` (version 1.0.1). See that file for the authoritative mapping.

## Overview

This document provides JSON-LD structured data recommendations for each e-commerce template type. Every page carries one `@graph` array, and every `@id` reference resolves to an entity defined on the same page.

**Business:** Spine Outfitters
**Business Type:** D2C
**E-commerce Model:** D2C (direct-sale catalog, own brand only, single Offer per product, no `seller` property)
**Site URL:** https://spine.example.com/
**IA Source:** /.spec/workspaces/schema-spine/deliverables/architecture/spine-ecommerce-ia/ia.md

---

## Self-Contained Schema Pattern

Google processes structured data page by page, so cross-page `@id` references cannot be resolved. Each indexable page includes the Organization entity in its own `@graph`. The Organization `@id` is always `[site-url]#organization` (`https://spine.example.com/#organization`). Only the property depth varies: full on HOME, compact elsewhere.

---

## Reference ID Convention

| ID Pattern | Entity Type | Defined On |
|------------|-------------|------------|
| `[site-url]#organization` | Organization | Every page except FUNCTIONAL (full on HOME, compact elsewhere) |
| `[site-url]#website` | WebSite | HOME only |
| `[current-url]#webpage` | WebPage or subtype | All pages |
| `[current-url]#breadcrumb` | BreadcrumbList | All pages |
| `[current-url]#product` | Product | PRODUCT pages |
| `[current-url]#offer` | Offer (nested in Product) | PRODUCT pages |
| `[current-url]#rating` | AggregateRating (nested in Product) | PRODUCT pages with reviews |
| `[current-url]#itemlist` | ItemList | CATEGORY and COLLECTION pages |

---

## Page Inventory Bindings

| Route | Template | Primary Schema | Breadcrumb Trail |
|-------|----------|----------------|------------------|
| / | HOME | Organization (full), WebSite | Home |
| /products/trail-pack/ | PRODUCT | Product + Offer | Home > Packs > Trail Pack 32L |
| /collections/packs/ | COLLECTION | CollectionPage + ItemList | Home > Packs |
| /cart/ | FUNCTIONAL | WebPage (noindex) | Home > Cart |

CATEGORY, BUYING-GUIDE, and COMPARISON templates are documented below for future IA pages. No current route binds them.

---

## Schema by Template Type

### HOME Template

**Schema Types:** Organization (full) + WebSite + WebPage + BreadcrumbList in `@graph`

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
      "name": "[business-name]",
      "url": "[site-url]"
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "name": "[page-name]"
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

**SearchAction:** Add `potentialAction` with a `SearchAction` to the WebSite entity only when the site ships a search page. The IA defines no search route, so it is not part of this plan.

---

### PRODUCT Template

**Schema Types:** Organization (compact) + WebPage + BreadcrumbList + Product (with nested Brand and Offer) in `@graph`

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
      "name": "[page-name]"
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
      "brand": {
        "@type": "Brand",
        "name": "[business-name]"
      },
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

**Required Product properties (Merchant listing eligibility):**

| Entity | Required Properties |
|--------|---------------------|
| Product | name, description, image, sku, brand, offers |
| Offer | price, priceCurrency, availability |

Set `availability` from live inventory (`InStock`, `OutOfStock`, `PreOrder`). Do not hardcode `InStock` for items that are not in stock.

**Conditional properties:**

| Property | When to Include | Schema |
|----------|----------------|--------|
| `aggregateRating` | Product has customer reviews | `AggregateRating` with `@id` `[current-url]#rating`, `ratingValue`, `reviewCount` |
| `review` | Individual reviews displayed on the page | Array of `Review` with `author`, `reviewRating` |
| `gtin`, `mpn` | Product has manufacturer IDs | String values |
| `color`, `size` | Variant attributes visible on the page | String values |

The IA records no reviews for the Trail Pack 32L, so `aggregateRating` and `review` are not planned. Add them only when first-party reviews are displayed on the page.

**D2C notes:** Brand is the store's own brand (`[business-name]`). One Offer per product. Omit `seller` because the seller is implied.

---

### CATEGORY Template

**Schema Types:** Organization (compact) + CollectionPage + BreadcrumbList + ItemList in `@graph`

Same graph as COLLECTION below. Use it for permanent product-type groupings.

---

### COLLECTION Template

**Schema Types:** Organization (compact) + CollectionPage + BreadcrumbList + ItemList in `@graph`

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
      "name": "[page-name]"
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

Emit one `ListItem` per product shown on the page, in display order. The IA lists one product for `/collections/packs/` (Trail Pack 32L), so that route renders a single `ListItem` with `[product-url-1]`.

---

### BUYING-GUIDE Template

**Schema Types:** Organization (compact) + WebPage + BreadcrumbList + Article in `@graph`, plus an optional ItemList for recommended products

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
      "name": "[page-name]"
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
      "headline": "[headline]",
      "author": { "@type": "Person", "name": "[author-name]" },
      "datePublished": "[date-published]",
      "publisher": { "@id": "[site-url]#organization" }
    }
  ]
}
```

When the guide embeds product picks, add an ItemList with `@id` `[current-url]#itemlist` using the COLLECTION ItemList shape.

---

### COMPARISON Template

**Schema Types:** Organization (compact) + WebPage + BreadcrumbList + Article in `@graph`

Use the BUYING-GUIDE graph without the ItemList. Do not add Product schema: the page compares products and does not sell them.

---

### FUNCTIONAL Template

**Schema Types:** WebPage + BreadcrumbList in `@graph`. Page carries `<meta name="robots" content="noindex">`.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "name": "[page-name]"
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

Cart, checkout, account, and search-results pages get no rich schema beyond BreadcrumbList. No entity references the Organization here, so it is not required on this template.

---

## Implementation Notes

1. **Self-contained pages:** Every page emits exactly one `<script type="application/ld+json">` holding one `@graph`. All `@id` references resolve on the same page.
2. **Consistent @id:** The Organization `@id` is always `[site-url]#organization`. Never vary it per page.
3. **Placement:** JSON-LD in `<head>`, ideally in the first 14KB.
4. **Entity ordering:** Define the Organization first in `@graph`, then the entities that reference it.
5. **Compact vs full:** HOME carries `logo` and `sameAs`. Inner pages carry `name` and `url`.
6. **Token values:** Per-route values the producer already knows are stamped in the machine plan `routes.*.tokens`. Remaining tokens (`logo-url`, `same-as-url`, `product-description`, `image-url-*`, `sku`, `price`, `currency-code`, `price-valid-until`) come from the business facts at build time.
7. **Validation:** After substituting all tokens, JSON-encode values, escape `</script>` as `<\/script>`, and validate with [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 7 e-commerce template types, 4 bound routes
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title and description values
- **Notes:** The Trail Pack 32L is placed under the Packs collection for its breadcrumb and the collection ItemList. Confirm this before build if the catalog structure differs.

---

## Machine Plan

The marked block below is the only machine-read region of this document. The prose and JSON-LD examples above are human documentation.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "ecommerce",
  "producer_revision": "ecommerce-schema-recommendation@1.0.1",
  "tokens": [
    "site-url",
    "current-url",
    "business-name",
    "page-name",
    "logo-url",
    "same-as-url",
    "product-name",
    "product-description",
    "image-url-1",
    "image-url-2",
    "sku",
    "price",
    "currency-code",
    "price-valid-until",
    "category-name",
    "category-url",
    "product-url-1",
    "product-url-2",
    "headline",
    "author-name",
    "date-published"
  ],
  "templates": {
    "HOME": {
      "@type": ["Organization", "WebSite", "WebPage", "BreadcrumbList"],
      "ids": {
        "organization": "[site-url]#organization",
        "website": "[site-url]#website",
        "webpage": "[current-url]#webpage",
        "breadcrumb": "[current-url]#breadcrumb"
      },
      "required_entities": ["Organization", "WebSite", "WebPage", "BreadcrumbList"],
      "required_properties": {
        "Organization": ["name", "url", "logo", "sameAs"],
        "WebSite": ["name", "url"],
        "BreadcrumbList": ["itemListElement"]
      },
      "required_relationships": []
    },
    "PRODUCT": {
      "@type": ["Product", "Offer", "Brand", "WebPage", "BreadcrumbList", "Organization"],
      "ids": {
        "organization": "[site-url]#organization",
        "webpage": "[current-url]#webpage",
        "breadcrumb": "[current-url]#breadcrumb",
        "product": "[current-url]#product",
        "offer": "[current-url]#offer"
      },
      "required_entities": ["Organization", "Product", "Offer", "WebPage", "BreadcrumbList"],
      "required_properties": {
        "Organization": ["name", "url"],
        "Product": ["name", "description", "image", "sku", "brand", "offers"],
        "Offer": ["price", "priceCurrency", "availability"],
        "BreadcrumbList": ["itemListElement"]
      },
      "required_relationships": [
        {"from": "product", "via": "offers", "to": "offer"}
      ]
    },
    "CATEGORY": {
      "@type": ["ItemList", "CollectionPage", "BreadcrumbList", "Organization"],
      "ids": {
        "organization": "[site-url]#organization",
        "webpage": "[current-url]#webpage",
        "breadcrumb": "[current-url]#breadcrumb",
        "itemlist": "[current-url]#itemlist"
      },
      "required_entities": ["Organization", "ItemList", "CollectionPage", "BreadcrumbList"],
      "required_properties": {
        "Organization": ["name", "url"],
        "ItemList": ["itemListElement"],
        "BreadcrumbList": ["itemListElement"]
      },
      "required_relationships": []
    },
    "COLLECTION": {
      "@type": ["ItemList", "CollectionPage", "BreadcrumbList", "Organization"],
      "ids": {
        "organization": "[site-url]#organization",
        "webpage": "[current-url]#webpage",
        "breadcrumb": "[current-url]#breadcrumb",
        "itemlist": "[current-url]#itemlist"
      },
      "required_entities": ["Organization", "ItemList", "CollectionPage", "BreadcrumbList"],
      "required_properties": {
        "Organization": ["name", "url"],
        "ItemList": ["itemListElement"],
        "BreadcrumbList": ["itemListElement"]
      },
      "required_relationships": []
    },
    "BUYING-GUIDE": {
      "@type": ["Article", "WebPage", "ItemList", "BreadcrumbList", "Organization"],
      "ids": {
        "organization": "[site-url]#organization",
        "webpage": "[current-url]#webpage",
        "breadcrumb": "[current-url]#breadcrumb"
      },
      "required_entities": ["Organization", "Article", "WebPage", "BreadcrumbList"],
      "required_properties": {
        "Organization": ["name", "url"],
        "Article": ["headline", "author", "datePublished"],
        "BreadcrumbList": ["itemListElement"]
      },
      "required_relationships": []
    },
    "COMPARISON": {
      "@type": ["Article", "WebPage", "BreadcrumbList", "Organization"],
      "ids": {
        "organization": "[site-url]#organization",
        "webpage": "[current-url]#webpage",
        "breadcrumb": "[current-url]#breadcrumb"
      },
      "required_entities": ["Organization", "Article", "WebPage", "BreadcrumbList"],
      "required_properties": {
        "Organization": ["name", "url"],
        "Article": ["headline", "author", "datePublished"],
        "BreadcrumbList": ["itemListElement"]
      },
      "required_relationships": []
    },
    "FUNCTIONAL": {
      "@type": ["WebPage", "BreadcrumbList"],
      "ids": {
        "webpage": "[current-url]#webpage",
        "breadcrumb": "[current-url]#breadcrumb"
      },
      "required_entities": ["WebPage", "BreadcrumbList"],
      "required_properties": {
        "BreadcrumbList": ["itemListElement"]
      },
      "required_relationships": []
    }
  },
  "routes": {
    "/": {
      "template": "HOME",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "current-url": "https://spine.example.com/",
        "business-name": "Spine Outfitters",
        "page-name": "Spine Outfitters - Outdoor Gear"
      }
    },
    "/products/trail-pack/": {
      "template": "PRODUCT",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "current-url": "https://spine.example.com/products/trail-pack/",
        "business-name": "Spine Outfitters",
        "page-name": "Trail Pack 32L",
        "product-name": "Trail Pack 32L",
        "category-name": "Packs",
        "category-url": "https://spine.example.com/collections/packs/"
      }
    },
    "/collections/packs/": {
      "template": "COLLECTION",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "current-url": "https://spine.example.com/collections/packs/",
        "business-name": "Spine Outfitters",
        "page-name": "Packs",
        "product-url-1": "https://spine.example.com/products/trail-pack/"
      }
    },
    "/cart/": {
      "template": "FUNCTIONAL",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "current-url": "https://spine.example.com/cart/",
        "business-name": "Spine Outfitters",
        "page-name": "Cart"
      }
    }
  }
}
```
