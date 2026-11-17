---
created: 2026-11-17
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: spine-ecommerce
business_type: D2C
business_schema_type: Organization
status: complete
---

# Schema Recommendations: spine-ecommerce

> Schema patterns defined in `subroutines/planning/ecommerce-schema-recommendation.md` (v1.0.2).

## Overview

JSON-LD recommendations for each e-commerce template type. Every page carries its entities in one `@graph` array, and every `@id` reference resolves on the same page.

**Business Type:** D2C (own brand, single Offer per product, no `seller`, first-party reviews)
**Page Plan:** /.spec/workspaces/schema-spine/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/schema-spine/deliverables/architecture/wireframes/spine-ecommerce/

| Route | Template | Entities |
|-------|----------|----------|
| / | HOME | Organization (full), WebSite, WebPage, BreadcrumbList |
| /products/trail-pack/ | PRODUCT | Organization (compact), WebPage, Product (Offer, AggregateRating), BreadcrumbList |
| /collections/packs/ | COLLECTION | Organization (compact), CollectionPage, ItemList, BreadcrumbList |
| /cart/ | FUNCTIONAL | WebPage, BreadcrumbList (page is `noindex`) |

---

## Self-Contained Schema Pattern

Google reads structured data page by page. Each page includes the Organization entity it references. The `@id` stays `[site-url]#organization` on every page. Only the property depth changes (full on HOME, compact elsewhere). The business record uses `business_schema_type: OnlineStore`, but the ecommerce subroutine roots the graph in `Organization`, so `Organization` is used.

---

## Schema by Template Type

### HOME Template

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "[business-name]",
      "url": "[site-url]",
      "logo": {
        "@type": "ImageObject",
        "url": "[logo-url]"
      },
      "sameAs": [
        "[instagram-url]",
        "[facebook-url]"
      ]
    },
    {
      "@type": "WebSite",
      "@id": "[site-url]#website",
      "url": "[site-url]",
      "name": "[business-name]"
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "name": "[page-name]",
      "mainEntity": {
        "@id": "[site-url]#organization"
      }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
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

Required Product properties: `name`, `description`, `image`, `sku`, `brand`, `offers` (`price`, `priceCurrency`, `availability`). `aggregateRating` is included because the product wireframe has a `reviews` section that shows customer ratings. Fill it only from real reviews. If the product has none at build time, drop `aggregateRating`. `gtin`/`mpn`, `color`/`size` and individual `review` entries are left out because no record or section supplies them.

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
      "mainEntity": {
        "@id": "[current-url]#product"
      }
    },
    {
      "@type": "Product",
      "@id": "[current-url]#product",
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
        "@id": "[current-url]#offer",
        "url": "[current-url]",
        "price": "[price]",
        "priceCurrency": "[currency-code]",
        "availability": "https://schema.org/InStock",
        "priceValidUntil": "[price-valid-until]",
        "itemCondition": "https://schema.org/NewCondition"
      },
      "aggregateRating": {
        "@type": "AggregateRating",
        "@id": "[current-url]#rating",
        "ratingValue": "[rating-value]",
        "reviewCount": "[review-count]"
      }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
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
          "name": "[category-name]",
          "item": "[category-url]"
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": "[page-name]",
          "item": "[current-url]"
        }
      ]
    }
  ]
}
```

### CATEGORY Template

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
      "mainEntity": {
        "@id": "[current-url]#itemlist"
      }
    },
    {
      "@type": "ItemList",
      "@id": "[current-url]#itemlist",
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
      "@id": "[current-url]#breadcrumb",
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
          "item": "[current-url]"
        }
      ]
    }
  ]
}
```

### COLLECTION Template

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
      "mainEntity": {
        "@id": "[current-url]#itemlist"
      }
    },
    {
      "@type": "ItemList",
      "@id": "[current-url]#itemlist",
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
      "@id": "[current-url]#breadcrumb",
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
          "item": "[current-url]"
        }
      ]
    }
  ]
}
```

### BUYING-GUIDE Template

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
      "@type": "Article",
      "@id": "[current-url]#article",
      "headline": "[headline]",
      "author": {
        "@type": "Person",
        "name": "[author-name]"
      },
      "datePublished": "[date-published]",
      "publisher": {
        "@id": "[site-url]#organization"
      }
    },
    {
      "@type": "ItemList",
      "@id": "[current-url]#itemlist",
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
      "@id": "[current-url]#breadcrumb",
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
          "name": "[category-name]",
          "item": "[category-url]"
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": "[page-name]",
          "item": "[current-url]"
        }
      ]
    }
  ]
}
```

### COMPARISON Template

No Product schema here. The page compares and does not sell.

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
      "@type": "Article",
      "@id": "[current-url]#article",
      "headline": "[headline]",
      "author": {
        "@type": "Person",
        "name": "[author-name]"
      },
      "datePublished": "[date-published]",
      "publisher": {
        "@id": "[site-url]#organization"
      }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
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
          "name": "[category-name]",
          "item": "[category-url]"
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": "[page-name]",
          "item": "[current-url]"
        }
      ]
    }
  ]
}
```

### FUNCTIONAL Template

Cart, checkout, account and search results. Apply `noindex`. No rich schema except BreadcrumbList.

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
          "item": "[current-url]"
        }
      ]
    }
  ]
}
```

---

## Machine Plan

This block is the only machine-read region of this document. The examples above are documentation.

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
    "current-url",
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
    "rating-value",
    "review-count",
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
          "@type": "Organization",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "url": "[site-url]",
          "logo": {
            "@type": "ImageObject",
            "url": "[logo-url]"
          },
          "sameAs": [
            "[instagram-url]",
            "[facebook-url]"
          ]
        },
        {
          "@type": "WebSite",
          "@id": "[site-url]#website",
          "url": "[site-url]",
          "name": "[business-name]"
        },
        {
          "@type": "WebPage",
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "mainEntity": {
            "@id": "[site-url]#organization"
          }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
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
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "mainEntity": {
            "@id": "[current-url]#product"
          }
        },
        {
          "@type": "Product",
          "@id": "[current-url]#product",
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
            "@id": "[current-url]#offer",
            "url": "[current-url]",
            "price": "[price]",
            "priceCurrency": "[currency-code]",
            "availability": "https://schema.org/InStock",
            "priceValidUntil": "[price-valid-until]",
            "itemCondition": "https://schema.org/NewCondition"
          },
          "aggregateRating": {
            "@type": "AggregateRating",
            "@id": "[current-url]#rating",
            "ratingValue": "[rating-value]",
            "reviewCount": "[review-count]"
          }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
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
              "name": "[category-name]",
              "item": "[category-url]"
            },
            {
              "@type": "ListItem",
              "position": 3,
              "name": "[page-name]",
              "item": "[current-url]"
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
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "mainEntity": {
            "@id": "[current-url]#itemlist"
          }
        },
        {
          "@type": "ItemList",
          "@id": "[current-url]#itemlist",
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
          "@id": "[current-url]#breadcrumb",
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
              "item": "[current-url]"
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
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "mainEntity": {
            "@id": "[current-url]#itemlist"
          }
        },
        {
          "@type": "ItemList",
          "@id": "[current-url]#itemlist",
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
          "@id": "[current-url]#breadcrumb",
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
              "item": "[current-url]"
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
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]"
        },
        {
          "@type": "Article",
          "@id": "[current-url]#article",
          "headline": "[headline]",
          "author": {
            "@type": "Person",
            "name": "[author-name]"
          },
          "datePublished": "[date-published]",
          "publisher": {
            "@id": "[site-url]#organization"
          }
        },
        {
          "@type": "ItemList",
          "@id": "[current-url]#itemlist",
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
          "@id": "[current-url]#breadcrumb",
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
              "name": "[category-name]",
              "item": "[category-url]"
            },
            {
              "@type": "ListItem",
              "position": 3,
              "name": "[page-name]",
              "item": "[current-url]"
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
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]"
        },
        {
          "@type": "Article",
          "@id": "[current-url]#article",
          "headline": "[headline]",
          "author": {
            "@type": "Person",
            "name": "[author-name]"
          },
          "datePublished": "[date-published]",
          "publisher": {
            "@id": "[site-url]#organization"
          }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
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
              "name": "[category-name]",
              "item": "[category-url]"
            },
            {
              "@type": "ListItem",
              "position": 3,
              "name": "[page-name]",
              "item": "[current-url]"
            }
          ]
        }
      ]
    },
    "FUNCTIONAL": {
      "graph": [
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
              "item": "[current-url]"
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
        "site-url": "https://spine.example.com",
        "current-url": "https://spine.example.com/"
      }
    },
    "/products/trail-pack/": {
      "template": "PRODUCT",
      "tokens": {
        "site-url": "https://spine.example.com",
        "current-url": "https://spine.example.com/products/trail-pack/",
        "product-name": "Trail Pack 32L"
      }
    },
    "/collections/packs/": {
      "template": "COLLECTION",
      "tokens": {
        "site-url": "https://spine.example.com",
        "current-url": "https://spine.example.com/collections/packs/"
      }
    },
    "/cart/": {
      "template": "FUNCTIONAL",
      "tokens": {
        "site-url": "https://spine.example.com",
        "current-url": "https://spine.example.com/cart/"
      }
    }
  }
}
```

Every route's `tokens` map is stamped with `site-url` (from `business/info.md` `website`) and `current-url` (the page URL, `[site-url]` + route). `/products/trail-pack/` also carries `product-name` from the product wireframe. The other declared tokens (price, sku, images, ratings, category, product URLs) have no value in the business records or wireframes and are left for the facts file.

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
      "[current-url]#webpage": {
        "section": "hero"
      },
      "[current-url]#breadcrumb": {
        "section": "hero"
      }
    },
    "/products/trail-pack/": {
      "[site-url]#organization": {
        "fact": "business/info.md"
      },
      "[current-url]#webpage": {
        "section": "product-details"
      },
      "[current-url]#product": {
        "section": "product-details"
      },
      "[current-url]#breadcrumb": {
        "section": "product-details"
      }
    },
    "/collections/packs/": {
      "[site-url]#organization": {
        "fact": "business/info.md"
      },
      "[current-url]#webpage": {
        "section": "collection-intro"
      },
      "[current-url]#itemlist": {
        "section": "product-grid"
      },
      "[current-url]#breadcrumb": {
        "section": "collection-intro"
      }
    },
    "/cart/": {
      "[current-url]#webpage": {
        "section": "cart-items"
      },
      "[current-url]#breadcrumb": {
        "section": "cart-items"
      }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** Every page includes the entities it references in one `@graph`.
2. **Machine plan:** `templates.<NAME>.graph` is the entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The organization `@id` is always `[site-url]#organization`.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity ordering:** Organization first, then the entities that reference it.
6. **SearchAction omitted:** The page plan has no site search route, so the HOME WebSite entity carries no `potentialAction`. Add it when a search route exists.
7. **Validation:** After substituting all tokens, JSON-encode values and validate with `JSON.parse()`, [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for all e-commerce template types, 4 routes bound
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Notes:** Product facts (sku, price, currency, images, description, rating values) must come from a product record before build. None exist under `/.spec/shared/business/`.
