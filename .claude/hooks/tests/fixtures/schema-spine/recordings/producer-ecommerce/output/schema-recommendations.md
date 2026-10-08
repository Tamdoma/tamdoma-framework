---
created: 2026-10-08
skill: test-audit-technical-seo
mode: planning
version: 2.2.0
project: spine-ecommerce
business_type: D2C
business_schema_type: Organization
status: complete
---

# Schema Recommendations: spine-ecommerce

> Schema patterns defined in `subroutines/planning/ecommerce-schema-recommendation.md`. See that file for the authoritative templates.

## Overview

JSON-LD recommendations for each e-commerce template type of Spine Outfitters, a D2C outdoor gear store. Every indexable page carries the Organization entity and its page-specific entities in one `@graph` array, so every `@id` reference resolves on the same page.

**Business Type:** D2C
**E-commerce Model:** D2C (direct sale, own brand, single Offer per product)
**IA Source:** /.spec/workspaces/schema-spine/deliverables/architecture/spine-ecommerce-ia/ia.md
**Site URL:** https://spine.example.com/

---

## Self-Contained Schema Pattern

Google reads structured data one page at a time, so a cross-page `@id` reference is a dangling pointer. Each page defines the Organization alongside its own entities. The Organization `@id` stays `[site-url]#organization` on every page. Only its depth changes: full on HOME (`logo`, `sameAs`), compact elsewhere (`name`, `url`).

## Reference ID Convention

| ID Pattern | Entity | Defined On |
|------------|--------|------------|
| `[site-url]#organization` | Organization | Every page except FUNCTIONAL |
| `[site-url]#website` | WebSite | HOME only |
| `[page-url]#webpage` | WebPage, CollectionPage | All pages |
| `[page-url]#breadcrumb` | BreadcrumbList | All pages |
| `[page-url]#product` | Product | PRODUCT |
| `[page-url]#offer` | Offer (nested in Product) | PRODUCT |
| `[page-url]#itemlist` | ItemList | CATEGORY, COLLECTION |
| `[page-url]#article` | Article | BUYING-GUIDE, COMPARISON |

`[site-url]` is the homepage URL with a trailing slash. `[page-url]` is the current page's absolute URL.

## Route Bindings

| Route | IA Template | Schema Template | Notes |
|-------|-------------|-----------------|-------|
| / | HOME | HOME | - |
| /products/trail-pack/ | PRODUCT | PRODUCT | Product name "Trail Pack 32L" |
| /collections/packs/ | COLLECTION | COLLECTION | - |
| /cart/ | FUNCTIONAL | FUNCTIONAL | noindex |

---

## Schema by Template Type

### HOME Template

**Schema Types:** Organization (full) + WebSite + WebPage + BreadcrumbList

Full Organization carries `logo` and `sameAs`. WebSite is defined on HOME only. No SearchAction: the IA declares no site-search route, so `potentialAction` is left out until a search page exists.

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
        "[social-profile-url]"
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
      "publisher": {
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

---

### PRODUCT Template

**Schema Types:** Organization (compact) + WebPage + Product (nested Offer) + BreadcrumbList

D2C model: one Offer per product, `brand` is the store's own brand, no `seller`. The IA records no customer reviews, so `aggregateRating` and `review` are left out. No manufacturer IDs are known, so `gtin`/`mpn` are left out. Add each one only when its condition becomes true.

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
      "mainEntity": {
        "@id": "[page-url]#product"
      },
      "publisher": {
        "@id": "[site-url]#organization"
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

**Schema Types:** Organization (compact) + CollectionPage + ItemList + BreadcrumbList

ItemList `itemListElement` lists one ListItem per product URL shown on the page. Extend the array to match the real product count.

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
      "mainEntity": {
        "@id": "[page-url]#itemlist"
      },
      "publisher": {
        "@id": "[site-url]#organization"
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

**Schema Types:** Organization (compact) + CollectionPage + ItemList + BreadcrumbList

Same structure as CATEGORY. Used for curated groupings such as `/collections/packs/`.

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
      "mainEntity": {
        "@id": "[page-url]#itemlist"
      },
      "publisher": {
        "@id": "[site-url]#organization"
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

**Schema Types:** Organization (compact) + WebPage + Article + BreadcrumbList

Article carries the editorial content. An ItemList of recommended products is optional and is added only when the guide embeds product picks.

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
      "mainEntity": {
        "@id": "[page-url]#article"
      },
      "publisher": {
        "@id": "[site-url]#organization"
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

**Schema Types:** Organization (compact) + WebPage + Article + BreadcrumbList

No Product schema here. The page compares products and does not sell them.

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
      "mainEntity": {
        "@id": "[page-url]#article"
      },
      "publisher": {
        "@id": "[site-url]#organization"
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

**Schema Types:** WebPage + BreadcrumbList

Cart, checkout, account, and search results. Ship `<meta name="robots" content="noindex">`. No rich schema except BreadcrumbList, so the graph carries no Organization and the WebPage references nothing off-page.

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

## Product Property Checklist

| Property | Status | Condition |
|----------|--------|-----------|
| name, description, image, sku, brand | Required | Always |
| offers.price, offers.priceCurrency, offers.availability | Required | Always |
| offers.priceValidUntil, offers.itemCondition | Included | Always (from the subroutine template) |
| aggregateRating | Conditional | Only when the product has customer reviews |
| review | Conditional | Only when individual reviews are displayed |
| gtin, mpn | Conditional | Only when manufacturer IDs exist |
| color, size | Conditional | Only when variant attributes are visible |

---

## Implementation Notes

1. **Placement:** One `<script type="application/ld+json">` in `<head>` holding the `@graph` for the page.
2. **Entity order:** Organization first, then the entities that reference it.
3. **Escaping:** JSON-encode every substituted value and write `</script>` as `<\/script>` inside strings.
4. **Unresolved tokens:** The IA does not supply logo, social profile, product description, images, SKU, price, currency, or collection product URLs. A facts file must supply them before injection.
5. **Validation:** After substitution, validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results), and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 7 e-commerce template types, 4 bound routes
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title and description values
- **Notes:** `/cart/` must ship a noindex robots meta.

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
    "business-name",
    "logo-url",
    "social-profile-url",
    "page-url",
    "page-name",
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
            "[social-profile-url]"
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
          "publisher": {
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
          "mainEntity": {
            "@id": "[page-url]#product"
          },
          "publisher": {
            "@id": "[site-url]#organization"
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
          "mainEntity": {
            "@id": "[page-url]#itemlist"
          },
          "publisher": {
            "@id": "[site-url]#organization"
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
          "mainEntity": {
            "@id": "[page-url]#itemlist"
          },
          "publisher": {
            "@id": "[site-url]#organization"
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
          "mainEntity": {
            "@id": "[page-url]#article"
          },
          "publisher": {
            "@id": "[site-url]#organization"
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
          "mainEntity": {
            "@id": "[page-url]#article"
          },
          "publisher": {
            "@id": "[site-url]#organization"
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
        "business-name": "Spine Outfitters",
        "page-name": "Home"
      }
    },
    "/products/trail-pack/": {
      "template": "PRODUCT",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/products/trail-pack/",
        "business-name": "Spine Outfitters",
        "page-name": "Trail Pack",
        "product-name": "Trail Pack 32L"
      }
    },
    "/collections/packs/": {
      "template": "COLLECTION",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/collections/packs/",
        "business-name": "Spine Outfitters",
        "page-name": "Packs"
      }
    },
    "/cart/": {
      "template": "FUNCTIONAL",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/cart/",
        "business-name": "Spine Outfitters",
        "page-name": "Cart"
      }
    }
  }
}
```
