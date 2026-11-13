---
created: 2026-11-13
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: spine-ecommerce
business_type: D2C
business_schema_type: Organization
status: complete
---

# Schema Recommendations: spine-ecommerce

> Schema patterns defined in `subroutines/planning/ecommerce-schema-recommendation.md` (v1.0.2). See that file for the authoritative templates.

## Overview

JSON-LD structured data recommendations for each e-commerce template type. Every page carries its entities in a single `@graph` array so all `@id` references resolve on the same page.

**Business:** Spine Outfitters
**Business Type:** D2C (ecommerce model: D2C, own brand only)
**Site URL:** https://spine.example.com/ (from the IA)
**IA Source:** /.spec/workspaces/schema-spine/deliverables/architecture/spine-ecommerce-ia/ia.md

### Token Convention

- `[site-url]` is the homepage base URL (`[Home_URL]`), with a trailing slash: `https://spine.example.com/`.
- `[page-url]` is the current page URL (`[Current_URL]`), for example `https://spine.example.com/products/trail-pack/`.
- Every route in the machine plan carries resolved `site-url`, `page-url`, `page-name`, and `business-name` values. All other tokens are business facts the IA does not supply and come from the facts file.

---

## Self-Contained Schema Pattern

Google processes structured data page by page, so cross-page `@id` references cannot be resolved. Each indexable page includes the Organization entity in its own `@graph`. The `@id` stays `[site-url]#organization` on every page. Only property depth varies: full on HOME, compact elsewhere.

---

## Page Inventory

| Route | Template | Primary Schema | Indexing |
|-------|----------|----------------|----------|
| / | HOME | Organization (full), WebSite | index |
| /products/trail-pack/ | PRODUCT | Product + Offer | index |
| /collections/packs/ | COLLECTION | CollectionPage + ItemList | index |
| /shop/day-packs/ | CATEGORY | CollectionPage + ItemList | index |
| /guides/what-to-pack-for-a-day-hike/ | BUYING-GUIDE | Article | index |
| /cart/ | FUNCTIONAL | WebPage + BreadcrumbList only | noindex |

COMPARISON is documented below for completeness. No IA route uses it yet.

---

## Schema by Template Type

### HOME Template

**Schema:** Organization (full, with `logo` and `sameAs`) + WebSite + WebPage + BreadcrumbList.

The WebSite entity omits `potentialAction` (SearchAction). The subroutine ties SearchAction to site search, and the IA defines no search route. Add it when a search page exists.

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
      "sameAs": [
        "[same-as-url]"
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
      "breadcrumb": {
        "@id": "[page-url]#breadcrumb"
      },
      "isPartOf": {
        "@id": "[site-url]#website"
      },
      "about": {
        "@id": "[site-url]#organization"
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

---

### PRODUCT Template

**Schema:** Organization (compact) + WebPage + Product (with nested Offer) + BreadcrumbList.

Required Product properties (Google merchant listing eligibility):

| Property | Status |
|----------|--------|
| name | Required, included |
| description | Required, included |
| image | Required, included |
| sku | Required, included |
| brand | Required, included (D2C: own brand, `[business-name]`) |
| offers.price | Required, included |
| offers.priceCurrency | Required, included |
| offers.availability | Required, included |

Conditional properties, all omitted because the IA supplies no evidence for them:

| Property | Add When |
|----------|----------|
| aggregateRating (`[page-url]#rating`) | The product has customer reviews |
| review | Individual reviews are displayed |
| gtin, mpn | The product has manufacturer IDs |
| color, size | Variant attributes are visible |

D2C rules applied: single Offer per product, no `seller` property, first-party reviews only.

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
      "breadcrumb": {
        "@id": "[page-url]#breadcrumb"
      },
      "mainEntity": {
        "@id": "[page-url]#product"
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
        "name": "[business-name]"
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

---

### CATEGORY Template

**Schema:** Organization (compact) + CollectionPage + ItemList + BreadcrumbList. One `ListItem` per product shown on the page. Two are shown as the pattern.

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
      "breadcrumb": {
        "@id": "[page-url]#breadcrumb"
      },
      "mainEntity": {
        "@id": "[page-url]#itemlist"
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
        },
        {
          "@type": "ListItem",
          "position": 2,
          "url": "[product-url-2]"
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

---

### COLLECTION Template

**Schema:** Same as CATEGORY. Used for curated groupings such as `/collections/packs/`.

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
      "breadcrumb": {
        "@id": "[page-url]#breadcrumb"
      },
      "mainEntity": {
        "@id": "[page-url]#itemlist"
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
        },
        {
          "@type": "ListItem",
          "position": 2,
          "url": "[product-url-2]"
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

---

### BUYING-GUIDE Template

**Schema:** Organization (compact) + WebPage + Article + BreadcrumbList. The optional product-recommendation ItemList is omitted because the IA lists no products embedded in the guide. Add it when the written guide links specific products.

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

---

### COMPARISON Template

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

---

### FUNCTIONAL Template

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

## Implementation Notes

1. **Self-contained pages:** Each indexable page includes the Organization entity and its page-specific entities in one `@graph`.
2. **Consistent @id:** The Organization `@id` is always `[site-url]#organization`.
3. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
4. **Entity ordering:** Organization first, then the entities that reference it.
5. **Breadcrumbs:** The IA is flat. Every inner page sits one level below Home, so inner breadcrumbs are Home > page. `/products/` and `/shop/` are not IA pages and get no breadcrumb item.
6. **Validation:** After substituting all tokens, JSON-encode values and validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results), and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 7 template types, 6 bound routes
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title and description values
- **Notes:** The facts file must supply `logo-url`, `same-as-url`, `product-name`, `product-description`, `image-url-1`, `image-url-2`, `sku`, `price`, `currency-code`, `price-valid-until`, `product-url-1`, `product-url-2`, `headline`, `author-name`, and `date-published` where the bound template uses them.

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
          "@type": "Organization",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "url": "[site-url]",
          "logo": "[logo-url]",
          "sameAs": [
            "[same-as-url]"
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
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          },
          "isPartOf": {
            "@id": "[site-url]#website"
          },
          "about": {
            "@id": "[site-url]#organization"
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
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          },
          "mainEntity": {
            "@id": "[page-url]#product"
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
            "name": "[business-name]"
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
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          },
          "mainEntity": {
            "@id": "[page-url]#itemlist"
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
            },
            {
              "@type": "ListItem",
              "position": 2,
              "url": "[product-url-2]"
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
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          },
          "mainEntity": {
            "@id": "[page-url]#itemlist"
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
            },
            {
              "@type": "ListItem",
              "position": 2,
              "url": "[product-url-2]"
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
        "business-name": "Spine Outfitters"
      }
    },
    "/products/trail-pack/": {
      "template": "PRODUCT",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/products/trail-pack/",
        "page-name": "Trail Pack",
        "business-name": "Spine Outfitters"
      }
    },
    "/collections/packs/": {
      "template": "COLLECTION",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/collections/packs/",
        "page-name": "Packs",
        "business-name": "Spine Outfitters"
      }
    },
    "/shop/day-packs/": {
      "template": "CATEGORY",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/shop/day-packs/",
        "page-name": "Day Packs",
        "business-name": "Spine Outfitters"
      }
    },
    "/guides/what-to-pack-for-a-day-hike/": {
      "template": "BUYING-GUIDE",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/guides/what-to-pack-for-a-day-hike/",
        "page-name": "What to Pack for a Day Hike",
        "business-name": "Spine Outfitters"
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
