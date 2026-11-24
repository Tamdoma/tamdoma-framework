---
created: 2026-11-25
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: spine-ecommerce
business_type: D2C
business_schema_type: OnlineStore
status: complete
---

# Schema Recommendations: spine-ecommerce

> Schema patterns defined in `subroutines/planning/ecommerce-schema-recommendation.md`.

## Overview

JSON-LD recommendations for every template type of the Spine Outfitters D2C online store. Every page carries its entities in one `@graph` array, so every `@id` reference resolves on the same page.

**Business Type:** D2C (ecommerce model: D2C, own brand, single Offer per product, no `seller`)
**Business Schema Type:** OnlineStore (from `business/info.md`), an Organization subtype
**Page Plan:** `/.spec/workspaces/schema-spine/deliverables/architecture/ia/page-plan.yaml`
**Wireframes:** `/.spec/workspaces/schema-spine/deliverables/architecture/wireframes/spine-ecommerce/`

---

## Self-Contained Schema Pattern

Google reads structured data page by page. Each indexable page includes the OnlineStore entity with the same `@id` (`[site-url]#organization`): full on HOME, compact (name, url) elsewhere. FUNCTIONAL pages are noindex and carry only WebPage and BreadcrumbList.

`[site-url]` is the homepage URL with its trailing slash (`https://spine.example.com/`). `[page-url]` is the current page URL. Every route in the machine plan stamps both values.

---

## Route Bindings

| Route | Template Type | Primary Schema | Secondary Schema | Indexing |
|-------|---------------|----------------|------------------|----------|
| `/` | HOME | OnlineStore (full), WebSite | WebPage, BreadcrumbList | index |
| `/products/trail-pack/` | PRODUCT | Product (Offer, AggregateRating, Review nested) | WebPage, BreadcrumbList, OnlineStore (compact) | index |
| `/collections/packs/` | COLLECTION | ItemList, CollectionPage | BreadcrumbList, OnlineStore (compact) | index |
| `/cart/` | FUNCTIONAL | WebPage | BreadcrumbList | noindex |

CATEGORY, BUYING-GUIDE and COMPARISON templates are declared in the plan for completeness. No page-plan route binds them.

---

## Schema by Template Type

### HOME

Full OnlineStore with `logo`, `sameAs`, contact details and address. WebSite carries no `potentialAction` SearchAction because the page plan has no site search page.

### PRODUCT

The `reviews` section on `/products/trail-pack/` shows customer ratings and reviews, so `aggregateRating` and `review` are included. Emit them only when the page renders real reviews. Drop both when the product has none.

```json
{
  "@context": "https://schema.org",
  "@graph": [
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
      "image": ["[image-url-1]", "[image-url-2]", "[image-url-3]"],
      "sku": "[sku]",
      "brand": { "@type": "Brand", "name": "[business-name]" },
      "offers": {
        "@type": "Offer",
        "@id": "[page-url]#offer",
        "url": "[page-url]",
        "price": "[price]",
        "priceCurrency": "[currency-code]",
        "availability": "[availability]",
        "priceValidUntil": "[price-valid-until]",
        "itemCondition": "https://schema.org/NewCondition"
      },
      "aggregateRating": {
        "@type": "AggregateRating",
        "@id": "[page-url]#rating",
        "ratingValue": "[rating-value]",
        "reviewCount": "[review-count]"
      },
      "review": [
        {
          "@type": "Review",
          "author": { "@type": "Person", "name": "[review-author]" },
          "reviewRating": { "@type": "Rating", "ratingValue": "[review-rating]" }
        }
      ]
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[page-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
      ]
    }
  ]
}
```

**Product property checklist**

| Property | Status | Source at build |
|----------|--------|-----------------|
| name | Required | Stamped: `Trail Pack 32L` (wireframe `product-gallery`) |
| description | Required | Product catalog |
| image | Required | Product catalog (front, back, side views per `product-gallery`) |
| sku | Required | Product catalog |
| brand | Required | `Spine Outfitters` (D2C own brand) |
| offers.price | Required | Product catalog |
| offers.priceCurrency | Required | Product catalog |
| offers.availability | Required | Live stock status shown in `product-details`, as a schema.org URL (e.g. `https://schema.org/InStock`) |
| aggregateRating | Conditional | Only when real reviews exist |
| review | Conditional | Only when individual reviews render |
| gtin, mpn | Omitted | No manufacturer IDs in the business records |
| color, size | Omitted | No variant attributes in the wireframe |

### COLLECTION and CATEGORY

CollectionPage plus ItemList. The plan's ItemList carries one ListItem: `[product-url-1]` is stamped to the only planned pack, `/products/trail-pack/`. The build appends one ListItem per product in `product-grid`, with ascending `position`.

### BUYING-GUIDE and COMPARISON

Article with `headline`, `author`, `datePublished`, `image` and `publisher`. No Product schema on comparison pages. The optional buying-guide ItemList is left out because no guide route exists.

### FUNCTIONAL

WebPage plus BreadcrumbList only. Apply `<meta name="robots" content="noindex">` on `/cart/`.

---

## E-Commerce Model Nuances (D2C)

| Concern | Applied |
|---------|---------|
| Brand in Product schema | Own brand only (`[business-name]`) |
| Offer schema | Single Offer per product |
| Seller property | Omitted (implied) |
| Review sourcing | First-party reviews only |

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
    "page-name",
    "business-name",
    "business-description",
    "logo-url",
    "instagram-url",
    "facebook-url",
    "email",
    "phone",
    "street",
    "city",
    "state",
    "zip",
    "product-name",
    "product-description",
    "image-url-1",
    "image-url-2",
    "image-url-3",
    "sku",
    "price",
    "currency-code",
    "availability",
    "price-valid-until",
    "rating-value",
    "review-count",
    "review-author",
    "review-rating",
    "product-url-1",
    "headline",
    "author-name",
    "date-published",
    "article-image"
  ],
  "templates": {
    "HOME": {
      "graph": [
        {
          "@type": "OnlineStore",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "description": "[business-description]",
          "url": "[site-url]",
          "logo": { "@type": "ImageObject", "url": "[logo-url]" },
          "sameAs": ["[instagram-url]", "[facebook-url]"],
          "email": "[email]",
          "telephone": "[phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[street]",
            "addressLocality": "[city]",
            "addressRegion": "[state]",
            "postalCode": "[zip]",
            "addressCountry": "US"
          }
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
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }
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
          "image": ["[image-url-1]", "[image-url-2]", "[image-url-3]"],
          "sku": "[sku]",
          "brand": { "@type": "Brand", "name": "[business-name]" },
          "offers": {
            "@type": "Offer",
            "@id": "[page-url]#offer",
            "url": "[page-url]",
            "price": "[price]",
            "priceCurrency": "[currency-code]",
            "availability": "[availability]",
            "priceValidUntil": "[price-valid-until]",
            "itemCondition": "https://schema.org/NewCondition"
          },
          "aggregateRating": {
            "@type": "AggregateRating",
            "@id": "[page-url]#rating",
            "ratingValue": "[rating-value]",
            "reviewCount": "[review-count]"
          },
          "review": [
            {
              "@type": "Review",
              "author": { "@type": "Person", "name": "[review-author]" },
              "reviewRating": { "@type": "Rating", "ratingValue": "[review-rating]" }
            }
          ]
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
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
            { "@type": "ListItem", "position": 1, "url": "[product-url-1]" }
          ]
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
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
            { "@type": "ListItem", "position": 1, "url": "[product-url-1]" }
          ]
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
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
          "image": "[article-image]",
          "publisher": { "@id": "[site-url]#organization" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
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
          "image": "[article-image]",
          "publisher": { "@id": "[site-url]#organization" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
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
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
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
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/",
        "page-name": "Home",
        "business-name": "Spine Outfitters",
        "business-description": "Spine Outfitters sells packs and field gear direct to hikers through its own online store.",
        "logo-url": "https://spine.example.com/logo.png",
        "instagram-url": "https://instagram.com/spineoutfitters",
        "facebook-url": "https://facebook.com/spineoutfitters",
        "email": "support@spine.example.com",
        "phone": "+1-555-013-6600",
        "street": "88 Trailhead Road",
        "city": "Bend",
        "state": "OR",
        "zip": "97701"
      }
    },
    "/products/trail-pack/": {
      "template": "PRODUCT",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/products/trail-pack/",
        "page-name": "Trail Pack",
        "business-name": "Spine Outfitters",
        "product-name": "Trail Pack 32L"
      }
    },
    "/collections/packs/": {
      "template": "COLLECTION",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/collections/packs/",
        "page-name": "Packs",
        "business-name": "Spine Outfitters",
        "product-url-1": "https://spine.example.com/products/trail-pack/"
      }
    },
    "/cart/": {
      "template": "FUNCTIONAL",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/cart/",
        "page-name": "Cart"
      }
    }
  }
}
```

## Schema Sources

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

---

## Implementation Notes

1. **Machine plan:** The `## Machine Plan` block is the only machine-read region. Its `templates.<NAME>.graph` is the entity array emitted for routes bound to that template.
2. **Consistent @id:** The OnlineStore `@id` is always `[site-url]#organization`.
3. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
4. **Entity ordering:** The organization entity comes first in each `@graph`, then the entities that reference it.
5. **Build-time tokens:** Product catalog values (description, images, sku, price, currency, availability, price-valid-until, ratings, reviews) are not in the business records and stay as tokens for the build to fill. Site, page and business values are stamped per route.
6. **Validation:** After substitution, JSON-encode values and check with the [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 7 template types, 4 bound routes
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Notes:** `/cart/` is noindex. Product `aggregateRating` and `review` must be dropped if the Trail Pack has no real reviews at build time.
