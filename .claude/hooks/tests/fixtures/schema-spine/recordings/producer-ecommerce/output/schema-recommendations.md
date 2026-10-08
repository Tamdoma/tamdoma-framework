---
created: 2026-10-08
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: spine-ecommerce
business_name: Spine Outfitters
business_type: D2C
business_scope: ECOMMERCE
ecommerce_model: D2C
producer_revision: ecommerce-schema-recommendation@1.0.2
status: complete
---

# Schema Recommendations: Spine Outfitters

> Schema patterns follow `subroutines/planning/ecommerce-schema-recommendation.md`.

## Overview

JSON-LD recommendations for every ecommerce template type. Each page emits one `@graph` array. Every `@id` reference resolves to an entity on the same page.

**Business Type:** D2C (own brand, single Offer per product, no `seller`)
**Site URL:** https://spine.example.com
**IA Source:** `/.spec/workspaces/schema-spine/deliverables/architecture/spine-ecommerce-ia/ia.md`

### Page Inventory

| Route | Template | Primary Schema | Indexing |
|-------|----------|----------------|----------|
| / | HOME | Organization (full), WebSite, WebPage, BreadcrumbList | index |
| /products/trail-pack/ | PRODUCT | Product (+ nested Offer), WebPage, BreadcrumbList, Organization (compact) | index |
| /collections/packs/ | COLLECTION | CollectionPage, ItemList, BreadcrumbList, Organization (compact) | index |
| /cart/ | FUNCTIONAL | WebPage, BreadcrumbList | noindex |

CATEGORY, BUYING-GUIDE, and COMPARISON templates are documented for future IA growth. No current route binds them.

---

## Token Convention

| Token | Meaning | Example value |
|-------|---------|---------------|
| `[site-url]` | Site base URL, no trailing slash | `https://spine.example.com` |
| `[page-url]` | Absolute URL of the current page | `https://spine.example.com/products/trail-pack/` |

`[page-url]` is the `[Current_URL]` of the subroutine. `[site-url]` is its `[Home_URL]`. Organization `@id` is always `[site-url]#organization` on every page.

---

## Schema by Template Type

### HOME

**Schema:** Organization (full) + WebSite + WebPage + BreadcrumbList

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
      "sameAs": ["[social-profile-url]"]
    },
    {
      "@type": "WebSite",
      "@id": "[site-url]#website",
      "name": "[business-name]",
      "url": "[site-url]",
      "publisher": { "@id": "[site-url]#organization" }
    },
    {
      "@type": "WebPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
      "isPartOf": { "@id": "[site-url]#website" },
      "mainEntity": { "@id": "[site-url]#organization" },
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
}
```

WebSite carries no `potentialAction` SearchAction. The IA defines no site search route, so a search URL pattern would be invented. Add SearchAction when a search page exists.

---

### PRODUCT

**Schema:** Organization (compact) + WebPage + Product (nested Offer) + BreadcrumbList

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
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
      "publisher": { "@id": "[site-url]#organization" },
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
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
      ]
    }
  ]
}
```

**Product property checklist**

| Property | Status | Notes |
|----------|--------|-------|
| name, description, image, sku, brand | Required | `brand` is Spine Outfitters (D2C own brand) |
| offers.price, offers.priceCurrency, offers.availability | Required | Single Offer. `availability` must match real stock at render time |
| offers.url, offers.priceValidUntil, offers.itemCondition | Included | From the subroutine example |
| aggregateRating (`[page-url]#rating`), review | Conditional | Omitted. The IA records no customer reviews |
| gtin, mpn | Conditional | Omitted. The IA records no manufacturer IDs |
| color, size | Conditional | Omitted. The IA records no visible variants |

The breadcrumb is two levels (Home > product). The IA tree places `/products/trail-pack/` directly under Home with no parent category page.

---

### CATEGORY and COLLECTION

**Schema:** Organization (compact) + CollectionPage + ItemList + BreadcrumbList. Both templates share this graph.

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
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
      "publisher": { "@id": "[site-url]#organization" },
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
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
      ]
    }
  ]
}
```

`itemListElement` shows the shape. Emit one ListItem per product actually listed on the page, in display order.

---

### BUYING-GUIDE

**Schema:** Organization (compact) + WebPage + Article + BreadcrumbList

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
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
      "publisher": { "@id": "[site-url]#organization" },
      "mainEntity": { "@id": "[page-url]#article" },
      "breadcrumb": { "@id": "[page-url]#breadcrumb" }
    },
    {
      "@type": "Article",
      "@id": "[page-url]#article",
      "headline": "[headline]",
      "author": { "@type": "Person", "name": "[author-name]" },
      "datePublished": "[date-published]",
      "image": "[article-image-url]",
      "publisher": { "@id": "[site-url]#organization" },
      "mainEntityOfPage": { "@id": "[page-url]#webpage" }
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

An ItemList of recommended products is optional. Add it (`[page-url]#itemlist`, same shape as COLLECTION) only when the guide embeds product picks.

---

### COMPARISON

**Schema:** Organization (compact) + WebPage + Article + BreadcrumbList. No Product schema, because the page compares and does not sell.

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
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
      "publisher": { "@id": "[site-url]#organization" },
      "mainEntity": { "@id": "[page-url]#article" },
      "breadcrumb": { "@id": "[page-url]#breadcrumb" }
    },
    {
      "@type": "Article",
      "@id": "[page-url]#article",
      "headline": "[headline]",
      "author": { "@type": "Person", "name": "[author-name]" },
      "datePublished": "[date-published]",
      "image": "[article-image-url]",
      "publisher": { "@id": "[site-url]#organization" },
      "mainEntityOfPage": { "@id": "[page-url]#webpage" }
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

---

### FUNCTIONAL

**Schema:** WebPage + BreadcrumbList only. Apply `<meta name="robots" content="noindex">`. No rich schema.

```json
{
  "@context": "https://schema.org",
  "@graph": [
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
```

---

## Implementation Notes

1. **Self-contained pages:** Each page emits one `<script type="application/ld+json">` with one `@graph`. Every `@id` reference resolves on the same page.
2. **Consistent @id:** Organization is `https://spine.example.com#organization` on every page that carries it.
3. **Entity order:** Organization first, then WebSite (HOME only), WebPage, the primary entity, and BreadcrumbList.
4. **Encoding:** JSON-encode substituted values and escape `</script>` as `<\/script>`.
5. **Unresolved facts:** The IA does not supply logo, social profiles, product description, images, SKU, price, currency, price validity, or collection membership. Those tokens stay open in the plan and must come from the schema facts file before render.
6. **Testing:** Validate with [Google Rich Results Test](https://search.google.com/test/rich-results) and [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 7 ecommerce template types, 4 bound routes
- **Next Skill:** dev-assemble-batch (`schema_recommendations_path`)
- **Related:** `meta-mapping.md` for titles and descriptions
- **Notes:** Every route binding stamps resolved `site-url` and `page-url`. All `@id` patterns therefore resolve with no bracket literal.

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
    "page-name",
    "logo-url",
    "social-profile-url",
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
    "date-published",
    "article-image-url"
  ],
  "templates": {
    "HOME": {
      "graph": [
        {
          "@type": "Organization",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "url": "[site-url]",
          "logo": "[logo-url]",
          "sameAs": ["[social-profile-url]"]
        },
        {
          "@type": "WebSite",
          "@id": "[site-url]#website",
          "name": "[business-name]",
          "url": "[site-url]",
          "publisher": { "@id": "[site-url]#organization" }
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "isPartOf": { "@id": "[site-url]#website" },
          "mainEntity": { "@id": "[site-url]#organization" },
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
          "@type": "Organization",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "url": "[site-url]"
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "publisher": { "@id": "[site-url]#organization" },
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
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
          ]
        }
      ]
    },
    "CATEGORY": {
      "graph": [
        {
          "@type": "Organization",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "url": "[site-url]"
        },
        {
          "@type": "CollectionPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "publisher": { "@id": "[site-url]#organization" },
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
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
          ]
        }
      ]
    },
    "COLLECTION": {
      "graph": [
        {
          "@type": "Organization",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "url": "[site-url]"
        },
        {
          "@type": "CollectionPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "publisher": { "@id": "[site-url]#organization" },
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
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
          ]
        }
      ]
    },
    "BUYING-GUIDE": {
      "graph": [
        {
          "@type": "Organization",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "url": "[site-url]"
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "publisher": { "@id": "[site-url]#organization" },
          "mainEntity": { "@id": "[page-url]#article" },
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
        },
        {
          "@type": "Article",
          "@id": "[page-url]#article",
          "headline": "[headline]",
          "author": { "@type": "Person", "name": "[author-name]" },
          "datePublished": "[date-published]",
          "image": "[article-image-url]",
          "publisher": { "@id": "[site-url]#organization" },
          "mainEntityOfPage": { "@id": "[page-url]#webpage" }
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
          "@type": "Organization",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "url": "[site-url]"
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "publisher": { "@id": "[site-url]#organization" },
          "mainEntity": { "@id": "[page-url]#article" },
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
        },
        {
          "@type": "Article",
          "@id": "[page-url]#article",
          "headline": "[headline]",
          "author": { "@type": "Person", "name": "[author-name]" },
          "datePublished": "[date-published]",
          "image": "[article-image-url]",
          "publisher": { "@id": "[site-url]#organization" },
          "mainEntityOfPage": { "@id": "[page-url]#webpage" }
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
        "site-url": "https://spine.example.com",
        "page-url": "https://spine.example.com/",
        "business-name": "Spine Outfitters",
        "page-name": "Spine Outfitters - Outdoor Gear"
      }
    },
    "/products/trail-pack/": {
      "template": "PRODUCT",
      "tokens": {
        "site-url": "https://spine.example.com",
        "page-url": "https://spine.example.com/products/trail-pack/",
        "business-name": "Spine Outfitters",
        "page-name": "Trail Pack 32L",
        "product-name": "Trail Pack 32L",
        "brand-name": "Spine Outfitters"
      }
    },
    "/collections/packs/": {
      "template": "COLLECTION",
      "tokens": {
        "site-url": "https://spine.example.com",
        "page-url": "https://spine.example.com/collections/packs/",
        "business-name": "Spine Outfitters",
        "page-name": "Packs Collection"
      }
    },
    "/cart/": {
      "template": "FUNCTIONAL",
      "tokens": {
        "site-url": "https://spine.example.com",
        "page-url": "https://spine.example.com/cart/",
        "page-name": "Cart"
      }
    }
  }
}
```
