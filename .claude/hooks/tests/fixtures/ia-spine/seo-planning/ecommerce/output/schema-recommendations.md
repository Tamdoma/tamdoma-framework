---
created: 2026-11-17
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: Fernhollow Tea Co. website
business_type: D2C
business_schema_type: Organization
status: complete
---

# Schema Recommendations: Fernhollow Tea Co. website

> Schema patterns defined in `subroutines/planning/ecommerce-schema-recommendation.md`. See that file for the authoritative templates.

## Overview

This document provides JSON-LD structured data recommendations for each e-commerce template type. Every page includes its entities in a single `@graph` array, so all `@id` references resolve on the same page.

**Business Type:** D2C (`facts/market.yaml#ecommerce_model`). Fernhollow Tea Co. is an online-only shop with no physical location, so the root entity is `Organization`, not a LocalBusiness subtype.
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/
**Planned routes:** 1 (`/shop/sencha`, template CATEGORY)

---

## Self-Contained Schema Pattern

Google processes structured data page by page. Cross-page `@id` references cannot be resolved, so each page carries the Organization entity next to its own entities. The `@id` stays `[site-url]#organization` on every page. Only the property depth changes: full on HOME (`logo`, `sameAs`), compact elsewhere (`name`, `url`). `[site-url]` is the homepage base URL (`[Home_URL]` in the subroutine).

---

## Schema by Template Type

FAQPage is not used on any template. FAQ rich results stopped in 2026-05, so the `faq` section on `/shop/sencha` gets no FAQ schema.

| Template | Entities in `@graph` | Notes |
|----------|----------------------|-------|
| HOME | Organization (full), WebSite with SearchAction, WebPage, BreadcrumbList | WebSite `@id` `[site-url]#website` exists on HOME only. |
| PRODUCT | Organization (compact), WebPage, Product with nested Offer, BreadcrumbList | Product carries name, description, image, sku, brand, offers (price, priceCurrency, availability). |
| CATEGORY | Organization (compact), CollectionPage, ItemList, BreadcrumbList | Bound to `/shop/sencha`. |
| COLLECTION | Organization (compact), CollectionPage, ItemList, BreadcrumbList | Same graph as CATEGORY. |
| BUYING-GUIDE | Organization (compact), WebPage, Article, BreadcrumbList | Optional product ItemList left out until a guide embeds product picks. |
| COMPARISON | Organization (compact), WebPage, Article, BreadcrumbList | No Product schema. The page compares, it does not sell. |
| FUNCTIONAL | WebPage, BreadcrumbList | Cart, checkout, account, search. Apply `noindex`. |

The full graph of every template is in the Machine Plan block below.

### CATEGORY Template (`/shop/sencha`)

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
      "name": "[page-title]",
      "publisher": {
        "@id": "[site-url]#organization"
      },
      "breadcrumb": {
        "@id": "[current-url]#breadcrumb"
      },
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

Notes for `/shop/sencha`:

- **ItemList:** one `ListItem` per product shown in the `product-card-grid` section. The business records hold one sencha product today (`products/sample-products/sencha-100g.md`, Sencha 100 g, 14.00 USD), so the list has one item until more are added. Its product URL is not set here because the page plan has no product route.
- **BreadcrumbList:** the page plan has no `/shop` or green-tea department page, so the `[category]` level is dropped and the trail is Home > Sencha. Add the middle level only when a parent route is planned.
- **No AggregateRating or Review:** the records hold no customer reviews. The wireframe also waives the `product-reviews` section for this reason.

### PRODUCT Template: D2C rules

- Brand is the own brand only. One `Offer` per product, no `AggregateOffer`, no `seller` property.
- Prices use `USD` (`facts/trust.yaml#pricing_stance`).
- `aggregateRating`, `review`, `gtin` and `mpn` stay out until the records hold reviews or manufacturer IDs.

---

## Machine Plan

This block is the only machine-read region of this document. The prose and JSON above are human documentation.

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
    "page-title",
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
            "target": "[search-url-template]",
            "query-input": "required name=search_term_string"
          }
        },
        {
          "@type": "WebPage",
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-title]",
          "isPartOf": {
            "@id": "[site-url]#website"
          },
          "about": {
            "@id": "[site-url]#organization"
          },
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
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
          "name": "[page-title]",
          "publisher": {
            "@id": "[site-url]#organization"
          },
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          },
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
          "name": "[page-title]",
          "publisher": {
            "@id": "[site-url]#organization"
          },
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          },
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
          "name": "[page-title]",
          "publisher": {
            "@id": "[site-url]#organization"
          },
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          },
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
          "name": "[page-title]",
          "publisher": {
            "@id": "[site-url]#organization"
          },
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          },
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
          "name": "[page-title]",
          "publisher": {
            "@id": "[site-url]#organization"
          },
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          },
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
          "@type": "WebPage",
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-title]",
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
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
  },
  "routes": {
    "/shop/sencha": {
      "template": "CATEGORY",
      "tokens": {
        "business-name": "Fernhollow Tea Co.",
        "page-title": "Sencha, Japan's Everyday Green Tea",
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
        "section": "hero"
      }
    }
  }
}
```

- `[site-url]#organization` is backed by `business/info.md` (business name and model).
- The CollectionPage (`#webpage`) and BreadcrumbList are backed by the `hero` section, which names the category.
- The ItemList is backed by the `product-card-grid` section, which lists the sencha products for sale.

---

## Implementation Notes

1. **Self-contained pages:** every page carries its entities in one `@graph`. No page references an `@id` defined only on another page.
2. **Machine plan:** `templates.<NAME>.graph` is the entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** the Organization `@id` is always `[site-url]#organization`.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity ordering:** Organization first, then the entities that reference it.
6. **FUNCTIONAL pages:** `noindex`, WebPage and BreadcrumbList only.
7. **Validation:** after substituting tokens, JSON-encode values and check with the [Google Rich Results Test](https://search.google.com/test/rich-results) or the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for all 7 e-commerce template types, 1 route bound (CATEGORY)
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Notes:** The records hold no site URL, logo or social profiles. `[site-url]`, `[logo-url]` and `[same-as-url]` stay as tokens until those exist.
