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

> Schema patterns defined in `subroutines/planning/ecommerce-schema-recommendation.md`. See that file for the authoritative templates.

## Overview

This document provides JSON-LD structured data recommendations for each e-commerce template type. Every indexable page includes the organization entity alongside page-specific schemas in a single `@graph` array, so all `@id` references resolve on the same page.

**Business Type:** D2C (ecommerce_model `D2C`)
**Business Schema Type:** OnlineStore (from `business/info.md`, an Organization subtype)
**Page Plan:** /.spec/workspaces/schema-spine/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/schema-spine/deliverables/architecture/wireframes/spine-ecommerce/

| Route | Template | Primary Schema |
|-------|----------|----------------|
| / | HOME | OnlineStore (full), WebSite, WebPage, BreadcrumbList |
| /products/trail-pack/ | PRODUCT | Product with nested Offer, WebPage, BreadcrumbList, OnlineStore (compact) |
| /collections/packs/ | COLLECTION | CollectionPage, ItemList, BreadcrumbList, OnlineStore (compact) |
| /cart/ | FUNCTIONAL | WebPage, BreadcrumbList (noindex) |

---

## Self-Contained Schema Pattern

Google processes structured data page by page. Cross-page `@id` references are dangling pointers. Each page carries the organization entity it references. The `@id` stays `[site-url]#organization` on every page. Only the property depth varies (full on HOME, compact elsewhere). WebSite appears on HOME only, so no inner page references it.

---

## Schema by Template Type

### HOME Template

Full OnlineStore with `logo` and `sameAs`, WebSite, WebPage and BreadcrumbList.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "OnlineStore",
      "@id": "[site-url]#organization",
      "name": "[business-name]",
      "url": "[site-url]",
      "logo": "[logo-url]",
      "sameAs": [
        "[instagram-url]",
        "[facebook-url]"
      ]
    },
    {
      "@type": "WebSite",
      "@id": "[site-url]#website",
      "url": "[site-url]",
      "name": "[business-name]",
      "publisher": {
        "@id": "[site-url]#organization"
      }
    },
    {
      "@type": "WebPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
      "isPartOf": {
        "@id": "[site-url]#website"
      },
      "about": {
        "@id": "[site-url]#organization"
      },
      "breadcrumb": {
        "@id": "[page-url]#breadcrumb"
      }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[page-url]#breadcrumb",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "[site-url]"
        }
      ]
    }
  ]
}
```

### PRODUCT Template

Product carries the full required set (name, description, image, sku, brand, offers with price, priceCurrency, availability). D2C: one Offer per product, own brand, no `seller`.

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
      "mainEntity": {
        "@id": "[page-url]#product"
      },
      "breadcrumb": {
        "@id": "[page-url]#breadcrumb"
      }
    },
    {
      "@type": "Product",
      "@id": "[page-url]#product",
      "name": "[product-name]",
      "description": "[product-description]",
      "image": [
        "[image-url-1]",
        "[image-url-2]"
      ],
      "sku": "[sku]",
      "brand": {
        "@type": "Brand",
        "name": "[brand-name]"
      },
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
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "[site-url]"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "[page-name]",
          "item": "[page-url]"
        }
      ]
    }
  ]
}
```

**Product property checklist:**

| Property | Status | Condition |
|----------|--------|-----------|
| name, description, image, sku, brand | Required | Always |
| offers.price, offers.priceCurrency, offers.availability | Required | Always |
| offers.priceValidUntil, offers.itemCondition | Included | Per section 4 template |
| aggregateRating | Conditional, not planned | Add `[page-url]#rating` only when real customer reviews exist |
| review | Conditional, not planned | Add only when individual reviews are displayed |
| gtin, mpn | Conditional, not planned | Add only when the product has manufacturer IDs |
| color, size | Conditional, not planned | Add only when variant attributes are visible |

### CATEGORY and COLLECTION Templates

CollectionPage (WebPage subtype) with an ItemList. The build emits one `ListItem` per product in the grid, numbered from 1.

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
      "@type": "CollectionPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
      "mainEntity": {
        "@id": "[page-url]#itemlist"
      },
      "breadcrumb": {
        "@id": "[page-url]#breadcrumb"
      }
    },
    {
      "@type": "ItemList",
      "@id": "[page-url]#itemlist",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "url": "[product-url-1]"
        }
      ]
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[page-url]#breadcrumb",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "[site-url]"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "[page-name]",
          "item": "[page-url]"
        }
      ]
    }
  ]
}
```

### BUYING-GUIDE and COMPARISON Templates

Article for the editorial content. No Product schema on comparison pages. No route in this page plan binds these templates.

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
      "mainEntity": {
        "@id": "[page-url]#article"
      },
      "breadcrumb": {
        "@id": "[page-url]#breadcrumb"
      }
    },
    {
      "@type": "Article",
      "@id": "[page-url]#article",
      "headline": "[headline]",
      "author": {
        "@type": "Person",
        "name": "[author-name]"
      },
      "datePublished": "[date-published]",
      "publisher": {
        "@id": "[site-url]#organization"
      },
      "mainEntityOfPage": {
        "@id": "[page-url]#webpage"
      }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[page-url]#breadcrumb",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "[site-url]"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "[page-name]",
          "item": "[page-url]"
        }
      ]
    }
  ]
}
```

### FUNCTIONAL Template

Cart, checkout, account and search pages. Apply `noindex`. WebPage and BreadcrumbList only.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
      "breadcrumb": {
        "@id": "[page-url]#breadcrumb"
      }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[page-url]#breadcrumb",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "[site-url]"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "[page-name]",
          "item": "[page-url]"
        }
      ]
    }
  ]
}
```

---

## Machine Plan

This artifact carries exactly one marked machine plan block. The block is the only machine-read region of this document. Every route's `tokens` map carries the resolved `site-url` and `page-url`, so the `@id`, `url` and breadcrumb values resolve without bracket literals. Product commerce tokens (description, images, sku, brand, price, currency, price-valid-until) have no business record yet and stay unresolved.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "ecommerce",
  "producer_revision": "ecommerce-schema-recommendation@1.0.2",
  "tokens": [
    "site-url",
    "business-name",
    "logo-url",
    "instagram-url",
    "facebook-url",
    "page-url",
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
          "sameAs": [
            "[instagram-url]",
            "[facebook-url]"
          ]
        },
        {
          "@type": "WebSite",
          "@id": "[site-url]#website",
          "url": "[site-url]",
          "name": "[business-name]",
          "publisher": {
            "@id": "[site-url]#organization"
          }
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "isPartOf": {
            "@id": "[site-url]#website"
          },
          "about": {
            "@id": "[site-url]#organization"
          },
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            {
              "@type": "ListItem",
              "position": 1,
              "name": "Home",
              "item": "[site-url]"
            }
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
          "mainEntity": {
            "@id": "[page-url]#product"
          },
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          }
        },
        {
          "@type": "Product",
          "@id": "[page-url]#product",
          "name": "[product-name]",
          "description": "[product-description]",
          "image": [
            "[image-url-1]",
            "[image-url-2]"
          ],
          "sku": "[sku]",
          "brand": {
            "@type": "Brand",
            "name": "[brand-name]"
          },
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
            {
              "@type": "ListItem",
              "position": 1,
              "name": "Home",
              "item": "[site-url]"
            },
            {
              "@type": "ListItem",
              "position": 2,
              "name": "[page-name]",
              "item": "[page-url]"
            }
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
          "mainEntity": {
            "@id": "[page-url]#itemlist"
          },
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          }
        },
        {
          "@type": "ItemList",
          "@id": "[page-url]#itemlist",
          "itemListElement": [
            {
              "@type": "ListItem",
              "position": 1,
              "url": "[product-url-1]"
            }
          ]
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            {
              "@type": "ListItem",
              "position": 1,
              "name": "Home",
              "item": "[site-url]"
            },
            {
              "@type": "ListItem",
              "position": 2,
              "name": "[page-name]",
              "item": "[page-url]"
            }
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
          "mainEntity": {
            "@id": "[page-url]#itemlist"
          },
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          }
        },
        {
          "@type": "ItemList",
          "@id": "[page-url]#itemlist",
          "itemListElement": [
            {
              "@type": "ListItem",
              "position": 1,
              "url": "[product-url-1]"
            }
          ]
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            {
              "@type": "ListItem",
              "position": 1,
              "name": "Home",
              "item": "[site-url]"
            },
            {
              "@type": "ListItem",
              "position": 2,
              "name": "[page-name]",
              "item": "[page-url]"
            }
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
          "mainEntity": {
            "@id": "[page-url]#article"
          },
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          }
        },
        {
          "@type": "Article",
          "@id": "[page-url]#article",
          "headline": "[headline]",
          "author": {
            "@type": "Person",
            "name": "[author-name]"
          },
          "datePublished": "[date-published]",
          "publisher": {
            "@id": "[site-url]#organization"
          },
          "mainEntityOfPage": {
            "@id": "[page-url]#webpage"
          }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            {
              "@type": "ListItem",
              "position": 1,
              "name": "Home",
              "item": "[site-url]"
            },
            {
              "@type": "ListItem",
              "position": 2,
              "name": "[page-name]",
              "item": "[page-url]"
            }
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
          "mainEntity": {
            "@id": "[page-url]#article"
          },
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          }
        },
        {
          "@type": "Article",
          "@id": "[page-url]#article",
          "headline": "[headline]",
          "author": {
            "@type": "Person",
            "name": "[author-name]"
          },
          "datePublished": "[date-published]",
          "publisher": {
            "@id": "[site-url]#organization"
          },
          "mainEntityOfPage": {
            "@id": "[page-url]#webpage"
          }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            {
              "@type": "ListItem",
              "position": 1,
              "name": "Home",
              "item": "[site-url]"
            },
            {
              "@type": "ListItem",
              "position": 2,
              "name": "[page-name]",
              "item": "[page-url]"
            }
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
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            {
              "@type": "ListItem",
              "position": 1,
              "name": "Home",
              "item": "[site-url]"
            },
            {
              "@type": "ListItem",
              "position": 2,
              "name": "[page-name]",
              "item": "[page-url]"
            }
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
        "logo-url": "https://spine.example.com/logo.png",
        "instagram-url": "https://instagram.com/spineoutfitters",
        "facebook-url": "https://facebook.com/spineoutfitters"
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
        "page-name": "Cart",
        "business-name": "Spine Outfitters"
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
    "/": {
      "[site-url]#organization": {
        "fact": "business/info.md"
      },
      "[site-url]#website": {
        "fact": "business/info.md"
      },
      "[page-url]#webpage": {
        "section": "hero"
      },
      "[page-url]#breadcrumb": {
        "fact": "business/info.md"
      }
    },
    "/products/trail-pack/": {
      "[site-url]#organization": {
        "fact": "business/info.md"
      },
      "[page-url]#webpage": {
        "section": "product-details"
      },
      "[page-url]#product": {
        "section": "product-details"
      },
      "[page-url]#breadcrumb": {
        "fact": "business/info.md"
      }
    },
    "/collections/packs/": {
      "[site-url]#organization": {
        "fact": "business/info.md"
      },
      "[page-url]#webpage": {
        "section": "collection-intro"
      },
      "[page-url]#itemlist": {
        "section": "product-grid"
      },
      "[page-url]#breadcrumb": {
        "fact": "business/info.md"
      }
    },
    "/cart/": {
      "[page-url]#webpage": {
        "section": "cart-items"
      },
      "[page-url]#breadcrumb": {
        "fact": "business/info.md"
      }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** Every page includes the entities it references in one `@graph`.
2. **Machine plan:** `templates.<NAME>.graph` is the authoritative entity array for routes bound to that template. Substitute route tokens before emitting.
3. **Consistent @id:** The organization `@id` is always `[site-url]#organization` (`https://spine.example.com/#organization`).
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity ordering:** Organization first, then the entities that reference it.
6. **Validation:** After substitution, JSON-encode values and validate with `JSON.parse()`, [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for all seven e-commerce template types, four bound routes
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Notes:**
  - WebSite carries no `SearchAction`. The page plan has no search route, so a search target URL would point at a page that does not exist. Add it when a search route is planned.
  - The PRODUCT template omits `aggregateRating`. The wireframe plans a reviews section, but no business record shows reviews exist.
  - Product commerce values (description, images, sku, brand, price, currency, price-valid-until) need a product record before build.
