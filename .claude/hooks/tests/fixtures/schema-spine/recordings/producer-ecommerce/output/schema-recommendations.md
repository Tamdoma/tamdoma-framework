---
created: 2026-11-17
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: spine-ecommerce
business_type: D2C
business_schema_type: OnlineStore
status: complete
---

# Schema Recommendations: spine-ecommerce

> Schema patterns follow `subroutines/planning/ecommerce-schema-recommendation.md` (v1.0.2).

## Overview

JSON-LD recommendations for the e-commerce template types of Spine Outfitters, a D2C online store. Every page carries its entities in one `@graph` array, so every `@id` reference resolves on the same page.

**Business Type:** D2C (ecommerce model: D2C)
**Page Plan:** `/.spec/workspaces/schema-spine/deliverables/architecture/ia/page-plan.yaml`
**Wireframes:** `/.spec/workspaces/schema-spine/deliverables/architecture/wireframes/spine-ecommerce/`
**Business Records:** `/.spec/shared/business/business/info.md`

---

## Self-Contained Schema Pattern

Google reads structured data page by page. Each page includes the store entity (`OnlineStore`, an Organization subtype taken from `business_schema_type` in the business records) next to its page entities. The store `@id` is `[site-url]#organization` on every page. HOME carries the full entity (`name`, `url`, `logo`, `sameAs`). Inner pages carry the compact entity (`name`, `url`). FUNCTIONAL pages carry only WebPage and BreadcrumbList.

---

## Reference ID Convention

| ID Pattern | Entity | Defined On |
|------------|--------|------------|
| `[site-url]#organization` | OnlineStore | Every page except FUNCTIONAL (full on HOME, compact elsewhere) |
| `[site-url]#website` | WebSite | HOME only |
| `[page-url]#webpage` | WebPage or CollectionPage | All pages |
| `[page-url]#breadcrumb` | BreadcrumbList | All pages |
| `[page-url]#product` | Product | PRODUCT |
| `[page-url]#offer` | Offer (nested in Product) | PRODUCT |
| `[page-url]#itemlist` | ItemList | CATEGORY, COLLECTION |
| `[page-url]#article` | Article | BUYING-GUIDE, COMPARISON |

`[page-url]` is the page's own absolute URL (the subroutine's `[Current_URL]`). `[site-url]` is the store origin (the subroutine's `[Home_URL]`).

---

## Page Type to Schema Mapping

| Template | Planned Routes | Entities in `@graph` | Notes |
|----------|----------------|----------------------|-------|
| HOME | `/` | OnlineStore (full), WebSite, WebPage, BreadcrumbList | No SearchAction: the page plan has no site-search route. |
| PRODUCT | `/products/trail-pack/` | OnlineStore (compact), WebPage, Product (with nested Brand and Offer), BreadcrumbList | AggregateRating held back until real reviews exist (see Decisions). |
| CATEGORY | none planned | OnlineStore (compact), CollectionPage, ItemList, BreadcrumbList | Same shape as COLLECTION. |
| COLLECTION | `/collections/packs/` | OnlineStore (compact), CollectionPage, ItemList, BreadcrumbList | ItemList lists each product URL from the `product-grid` section. |
| BUYING-GUIDE | none planned | OnlineStore (compact), WebPage, Article, BreadcrumbList | Optional product ItemList left out until a guide recommends products. |
| COMPARISON | none planned | OnlineStore (compact), WebPage, Article, BreadcrumbList | No Product schema: the page compares, it does not sell. |
| FUNCTIONAL | `/cart/` | WebPage, BreadcrumbList | Apply `<meta name="robots" content="noindex">`. No rich schema. |

FAQPage is not used anywhere: FAQ rich results stopped in 2026-05.

---

## Product Schema Checklist (PRODUCT)

| Property | Status | Source |
|----------|--------|--------|
| `name` | Required, planned | `product-details` section |
| `description` | Required, planned | `product-details` / `specs-table` sections |
| `image` | Required, planned | `product-gallery` section (front, back, side) |
| `sku` | Required, planned | Product data at build |
| `brand` (Brand) | Required, planned | Own brand only (D2C) |
| `offers.price` | Required, planned | `product-details` section |
| `offers.priceCurrency` | Required, planned | Store currency |
| `offers.availability` | Required, planned | `product-details` stock status |
| `aggregateRating` | Conditional, not planned | Add when the `reviews` section shows real customer reviews |
| `review` | Conditional, not planned | Add when individual reviews are displayed |
| `gtin` / `mpn` | Conditional, not planned | No manufacturer IDs in business records |
| `color` / `size` | Conditional, not planned | No visible variant attributes in the wireframe |

Product example (the PRODUCT template's Product entity):

```json
{
  "@type": "Product",
  "@id": "[page-url]#product",
  "name": "[product-name]",
  "description": "[product-description]",
  "image": ["[image-url-1]", "[image-url-2]"],
  "sku": "[sku]",
  "brand": { "@type": "Brand", "name": "[brand-name]" },
  "offers": {
    "@type": "Offer",
    "@id": "[page-url]#offer",
    "url": "[page-url]",
    "price": "[price]",
    "priceCurrency": "[currency-code]",
    "availability": "https://schema.org/InStock",
    "priceValidUntil": "[price-valid-until]",
    "itemCondition": "https://schema.org/NewCondition"
  }
}
```

Set `availability` from the live stock status (`InStock`, `OutOfStock`, `PreOrder`). The full graph for every template is in the machine plan below.

---

## E-Commerce Model Nuances (D2C)

| Concern | Applied |
|---------|---------|
| Brand in Product | Own brand only (`[brand-name]`) |
| Offer | One `Offer` per product, no `AggregateOffer` |
| Seller | Omitted (implied by the store) |
| Reviews | First-party reviews only, once they exist |

---

## Decisions

1. **Store type.** `OnlineStore` comes from `business_schema_type` in the business records. It is an Organization subtype, so it meets the "Organization on every page" rule.
2. **No SearchAction.** The page plan and wireframes contain no site-search page. A SearchAction target would be invented.
3. **AggregateRating held back.** The PRODUCT wireframe plans a `reviews` section, but the business records hold no review data. Add `aggregateRating` (`[page-url]#rating`) only when real reviews ship.
4. **Route tokens stamped.** Every planned route binds `site-url` (`https://spine.example.com`, from `website` in the business records) and `page-url` (`site-url` + route). Other tokens (product data, logo, social links, breadcrumb parent) resolve from facts at build time.

---

## Testing Tools

- [Google Rich Results Test](https://search.google.com/test/rich-results)
- [Schema.org Validator](https://validator.schema.org/)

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
    "page-url",
    "business-name",
    "logo-url",
    "instagram-url",
    "facebook-url",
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
      "graph": [
        {
          "@type": "OnlineStore",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "url": "[site-url]",
          "logo": "[logo-url]",
          "sameAs": ["[instagram-url]", "[facebook-url]"]
        },
        {
          "@type": "WebSite",
          "@id": "[site-url]#website",
          "url": "[site-url]",
          "name": "[business-name]",
          "publisher": { "@id": "[site-url]#organization" }
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "isPartOf": { "@id": "[site-url]#website" },
          "about": { "@id": "[site-url]#organization" },
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[page-url]" }
          ]
        }
      ]
    },
    "PRODUCT": {
      "graph": [
        {
          "@type": "OnlineStore",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "url": "[site-url]"
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "mainEntity": { "@id": "[page-url]#product" },
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
        },
        {
          "@type": "Product",
          "@id": "[page-url]#product",
          "name": "[product-name]",
          "description": "[product-description]",
          "image": ["[image-url-1]", "[image-url-2]"],
          "sku": "[sku]",
          "brand": { "@type": "Brand", "name": "[brand-name]" },
          "offers": {
            "@type": "Offer",
            "@id": "[page-url]#offer",
            "url": "[page-url]",
            "price": "[price]",
            "priceCurrency": "[currency-code]",
            "availability": "https://schema.org/InStock",
            "priceValidUntil": "[price-valid-until]",
            "itemCondition": "https://schema.org/NewCondition"
          }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]/" },
            { "@type": "ListItem", "position": 2, "name": "[category-name]", "item": "[category-url]" },
            { "@type": "ListItem", "position": 3, "name": "[product-name]", "item": "[page-url]" }
          ]
        }
      ]
    },
    "CATEGORY": {
      "graph": [
        {
          "@type": "OnlineStore",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "url": "[site-url]"
        },
        {
          "@type": "CollectionPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "mainEntity": { "@id": "[page-url]#itemlist" },
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
        },
        {
          "@type": "ItemList",
          "@id": "[page-url]#itemlist",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "url": "[product-url-1]" },
            { "@type": "ListItem", "position": 2, "url": "[product-url-2]" }
          ]
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]/" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
          ]
        }
      ]
    },
    "COLLECTION": {
      "graph": [
        {
          "@type": "OnlineStore",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "url": "[site-url]"
        },
        {
          "@type": "CollectionPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "mainEntity": { "@id": "[page-url]#itemlist" },
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
        },
        {
          "@type": "ItemList",
          "@id": "[page-url]#itemlist",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "url": "[product-url-1]" },
            { "@type": "ListItem", "position": 2, "url": "[product-url-2]" }
          ]
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]/" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
          ]
        }
      ]
    },
    "BUYING-GUIDE": {
      "graph": [
        {
          "@type": "OnlineStore",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "url": "[site-url]"
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "mainEntity": { "@id": "[page-url]#article" },
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
        },
        {
          "@type": "Article",
          "@id": "[page-url]#article",
          "headline": "[headline]",
          "author": { "@type": "Person", "name": "[author-name]" },
          "datePublished": "[date-published]",
          "publisher": { "@id": "[site-url]#organization" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]/" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
          ]
        }
      ]
    },
    "COMPARISON": {
      "graph": [
        {
          "@type": "OnlineStore",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "url": "[site-url]"
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "mainEntity": { "@id": "[page-url]#article" },
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
        },
        {
          "@type": "Article",
          "@id": "[page-url]#article",
          "headline": "[headline]",
          "author": { "@type": "Person", "name": "[author-name]" },
          "datePublished": "[date-published]",
          "publisher": { "@id": "[site-url]#organization" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]/" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
          ]
        }
      ]
    },
    "FUNCTIONAL": {
      "graph": [
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]/" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
          ]
        }
      ]
    }
  },
  "routes": {
    "/": {
      "template": "HOME",
      "tokens": {
        "site-url": "https://spine.example.com",
        "page-url": "https://spine.example.com/"
      }
    },
    "/products/trail-pack/": {
      "template": "PRODUCT",
      "tokens": {
        "site-url": "https://spine.example.com",
        "page-url": "https://spine.example.com/products/trail-pack/"
      }
    },
    "/collections/packs/": {
      "template": "COLLECTION",
      "tokens": {
        "site-url": "https://spine.example.com",
        "page-url": "https://spine.example.com/collections/packs/"
      }
    },
    "/cart/": {
      "template": "FUNCTIONAL",
      "tokens": {
        "site-url": "https://spine.example.com",
        "page-url": "https://spine.example.com/cart/"
      }
    }
  }
}
```

## Sources

<!-- schema-sources:v1 -->
```json
{
  "routes": {
    "/": {
      "[site-url]#organization": { "fact": "business/info.md" },
      "[site-url]#website": { "fact": "business/info.md" },
      "[page-url]#webpage": { "section": "hero" },
      "[page-url]#breadcrumb": { "section": "hero" }
    },
    "/products/trail-pack/": {
      "[site-url]#organization": { "fact": "business/info.md" },
      "[page-url]#webpage": { "section": "product-details" },
      "[page-url]#product": { "section": "product-details" },
      "[page-url]#breadcrumb": { "section": "product-details" }
    },
    "/collections/packs/": {
      "[site-url]#organization": { "fact": "business/info.md" },
      "[page-url]#webpage": { "section": "collection-intro" },
      "[page-url]#itemlist": { "section": "product-grid" },
      "[page-url]#breadcrumb": { "section": "collection-intro" }
    },
    "/cart/": {
      "[page-url]#webpage": { "section": "cart-items" },
      "[page-url]#breadcrumb": { "section": "cart-items" }
    }
  }
}
```
