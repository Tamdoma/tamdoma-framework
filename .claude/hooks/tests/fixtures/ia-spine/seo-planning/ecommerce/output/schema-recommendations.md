---
created: 2026-11-24
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: Fernhollow Tea Co.
business_type: D2C
business_schema_type: Organization
status: complete
---

# Schema Recommendations: Fernhollow Tea Co.

> Schema patterns defined in `subroutines/planning/ecommerce-schema-recommendation.md` (v1.0.2). See that file for the authoritative templates.

## Overview

This document provides JSON-LD structured data recommendations for each e-commerce template type. Every page includes the Organization entity alongside page-specific schemas in a single `@graph` array, so all `@id` references resolve on the same page.

**Business Type:** D2C (`facts/market.yaml#ecommerce_model`: DTC)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/

| Route | Template | Entities |
|-------|----------|----------|
| /shop/sencha | CATEGORY | Organization (compact), CollectionPage, ItemList, BreadcrumbList |

---

## Self-Contained Schema Pattern

Google processes structured data page by page, so cross-page `@id` references cannot be resolved. Each page includes the Organization entity alongside its page-specific schemas. The `@id` stays `[site-url]#organization` on every page. Only the property depth changes: full on HOME (`logo`, `sameAs`), compact elsewhere (`name`, `url`).

Fernhollow Tea Co. is an online-only store with no recorded address, so the root entity is `Organization`, not a LocalBusiness subtype.

---

## Schema by Template Type

### CATEGORY Template (bound to /shop/sencha)

**Schema Type:** Organization (compact) + CollectionPage + ItemList + BreadcrumbList in `@graph`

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
          "name": "[category]",
          "item": "[category-url]"
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": "[current-page]",
          "item": "[current-url]"
        }
      ]
    }
  ]
}
```

Route values for `/shop/sencha`:

- `[business-name]`: Fernhollow Tea Co. (`business/info.md`)
- `[category]`: Green tea, `[category-url]`: `[site-url]` + `shop/green-tea` (page-plan `tree_parent`, `products/departments/green-tea.md`)
- `[current-page]`: Sencha (page-plan `name`)
- ItemList: one `ListItem` per card in the `product-card-grid` section. The records list one sencha product, Sencha 100 g, so the built page carries one `ListItem`, not the two the template example shows.

### PRODUCT Template

**Schema Type:** Organization (compact) + WebPage + Product (with nested Offer) + BreadcrumbList in `@graph`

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
        "priceValidUntil": "[date]",
        "itemCondition": "https://schema.org/NewCondition"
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
          "name": "[category]",
          "item": "[category-url]"
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": "[current-page]",
          "item": "[current-url]"
        }
      ]
    }
  ]
}
```

**Required Product properties (Merchant listing eligibility):**

- [x] `name`, `description`, `image`, `sku`, `brand`
- [x] `offers.price`, `offers.priceCurrency`, `offers.availability`

**Conditional properties (add only when the condition holds):**

| Property | Condition | Status for this store |
|----------|-----------|-----------------------|
| `aggregateRating` (`[current-url]#rating`) | Product has customer reviews | Omitted. No review record exists (wireframe waiver: Customer reviews). |
| `review` | Individual reviews displayed | Omitted. Same reason. |
| `gtin`, `mpn` | Manufacturer IDs exist | Omitted. No record lists them. |
| `color`, `size` | Variant attributes visible | Omitted. No variants on record. |

### Other Template Types

No page-plan route uses these templates yet. Their full graphs are in the machine plan below.

| Template | Entities | Notes |
|----------|----------|-------|
| HOME | Organization (full), WebSite with SearchAction, WebPage, BreadcrumbList (Home only) | `[search-url-template]` is `[site-url]search?q={search_term_string}` when site search exists. |
| COLLECTION | Organization (compact), CollectionPage, ItemList, BreadcrumbList | Same graph as CATEGORY. |
| BUYING-GUIDE | Organization (compact), WebPage, Article, BreadcrumbList | Add an ItemList only when the guide embeds product recommendations. |
| COMPARISON | Organization (compact), WebPage, Article, BreadcrumbList | No Product schema. The page compares, it does not sell. |
| FUNCTIONAL | Organization (compact), WebPage, BreadcrumbList | Cart, checkout, account, search. Apply `noindex`. No rich schema. |

FAQPage is not used on any template. FAQ rich results stopped 2026-05, so the `faq` section on /shop/sencha gets no FAQPage entity.

---

## E-Commerce Model (D2C)

| Concern | Applied |
|---------|---------|
| Brand in Product schema | Own brand only (`[brand-name]` = Fernhollow Tea Co.) |
| Offer schema | Single `Offer` per product |
| Seller property | Omitted (implied) |
| Review sourcing | First-party only. None on record today. |
| Currency | `USD` (`facts/trust.yaml#pricing_stance`) |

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
    "logo-url",
    "same-as-url",
    "search-url-template",
    "category",
    "category-url",
    "current-page",
    "product-url-1",
    "product-url-2",
    "product-name",
    "product-description",
    "image-url-1",
    "image-url-2",
    "sku",
    "brand-name",
    "price",
    "currency-code",
    "date",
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
          },
          "potentialAction": {
            "@type": "SearchAction",
            "target": {
              "@type": "EntryPoint",
              "urlTemplate": "[search-url-template]"
            },
            "query-input": "required name=search_term_string"
          }
        },
        {
          "@type": "WebPage",
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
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
            "priceValidUntil": "[date]",
            "itemCondition": "https://schema.org/NewCondition"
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
              "name": "[category]",
              "item": "[category-url]"
            },
            {
              "@type": "ListItem",
              "position": 3,
              "name": "[current-page]",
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
              "name": "[category]",
              "item": "[category-url]"
            },
            {
              "@type": "ListItem",
              "position": 3,
              "name": "[current-page]",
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
              "name": "[category]",
              "item": "[category-url]"
            },
            {
              "@type": "ListItem",
              "position": 3,
              "name": "[current-page]",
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
          "mainEntity": {
            "@id": "[current-url]#article"
          }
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
              "name": "[category]",
              "item": "[category-url]"
            },
            {
              "@type": "ListItem",
              "position": 3,
              "name": "[current-page]",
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
          "mainEntity": {
            "@id": "[current-url]#article"
          }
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
              "name": "[category]",
              "item": "[category-url]"
            },
            {
              "@type": "ListItem",
              "position": 3,
              "name": "[current-page]",
              "item": "[current-url]"
            }
          ]
        }
      ]
    },
    "FUNCTIONAL": {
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
          "url": "[current-url]"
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
              "name": "[category]",
              "item": "[category-url]"
            },
            {
              "@type": "ListItem",
              "position": 3,
              "name": "[current-page]",
              "item": "[current-url]"
            }
          ]
        }
      ]
    }
  },
  "routes": {
    "/shop/sencha": {
      "template": "CATEGORY",
      "tokens": {
        "business-name": "Fernhollow Tea Co.",
        "category": "Green tea",
        "current-page": "Sencha"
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
      "[site-url]#organization": {
        "fact": "business/info.md"
      },
      "[current-url]#webpage": {
        "section": "hero"
      },
      "[current-url]#itemlist": {
        "section": "product-card-grid"
      },
      "[current-url]#breadcrumb": {
        "fact": "products/departments/green-tea.md"
      }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** Every page includes the Organization entity and its page-specific schemas in one `@graph`.
2. **Machine plan:** The `## Machine Plan` block is the only machine-read region. Its `templates.<NAME>.graph` is the entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The organization `@id` is always `[site-url]#organization`.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity ordering:** Organization first in the `@graph`, then the entities that reference it.
6. **Validation:** After substituting all tokens, JSON-encode values and validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 7 e-commerce template types, 1 route bound (`/shop/sencha` → CATEGORY)
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Notes:** The breadcrumb's position 2 points to `/shop/green-tea`, the page plan's `tree_parent`, which the page plan does not list as a route. The ItemList product URLs likewise have no PRODUCT route in the page plan. Build those pages or drop the links before launch. `[site-url]`, `[category-url]` and the product URLs stay tokens because no business record states the domain.
