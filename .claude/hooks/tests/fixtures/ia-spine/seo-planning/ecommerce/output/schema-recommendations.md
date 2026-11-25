---
created: 2026-11-25
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: ecommerce
business_type: D2C
business_schema_type: Organization
status: complete
---

# Schema Recommendations: ecommerce

> Schema patterns defined in `subroutines/planning/ecommerce-schema-recommendation.md`. See that file for the authoritative templates.

## Overview

This document provides JSON-LD structured data recommendations for each ecommerce template type. Every indexable page includes the organization entity alongside page-specific schemas in a single `@graph` array, so all `@id` references resolve on the same page.

**Business Type:** D2C (`facts/market.yaml#ecommerce_model` = DTC)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/

| Route | Template Type | Bound Template | Primary Schema |
|-------|---------------|----------------|----------------|
| /shop/sencha | CATEGORY | CATEGORY | CollectionPage + ItemList |

---

## Self-Contained Schema Pattern

Google processes structured data page by page. Cross-page `@id` references cannot be resolved. Each page includes the Organization entity alongside page-specific schemas. The `@id` stays `[site-url]#organization` on every page. Only property depth varies: full on HOME, compact elsewhere. WebSite (`[site-url]#website`) is defined on HOME only, so inner pages do not reference it.

---

## Schema by Template Type

### HOME Template

**Schema Type:** Organization (full) + WebSite with SearchAction + WebPage + BreadcrumbList in `@graph`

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
}
```

`[search-url-template]` is the site search URL with the literal `{search_term_string}` placeholder, for example `https://example.com/search?q={search_term_string}`. On HOME, `[current-url]` equals `[site-url]`.

---

### PRODUCT Template

**Schema Type:** Product (with nested Offer) + WebPage + BreadcrumbList + Organization (compact) in `@graph`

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
      "name": "[page-title]",
      "mainEntity": {
        "@id": "[current-url]#product"
      },
      "publisher": {
        "@id": "[site-url]#organization"
      },
      "breadcrumb": {
        "@id": "[current-url]#breadcrumb"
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

Required Product properties: name, description, image, sku, brand, offers (price, priceCurrency, availability). D2C model: own brand only in `brand`, a single Offer, no `seller`. Conditional: add `aggregateRating` (`[current-url]#rating`) and `review` only when first-party reviews exist, `gtin`/`mpn` only when the product has manufacturer IDs, `color`/`size` only when variant attributes show. No business record holds reviews or manufacturer IDs today, so none are included.

---

### CATEGORY Template

**Schema Type:** CollectionPage + ItemList + BreadcrumbList + Organization (compact) in `@graph`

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
      "mainEntity": {
        "@id": "[current-url]#itemlist"
      },
      "publisher": {
        "@id": "[site-url]#organization"
      },
      "breadcrumb": {
        "@id": "[current-url]#breadcrumb"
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

The template shows two ListItems as the pattern. The build emits one ListItem per product shown in the page's product grid, positions counting from 1. `/shop/sencha` lists one product today (Sencha 100 g, `products/sample-products/sencha-100g.md`), so its ItemList has one ListItem. Breadcrumb for `/shop/sencha`: Home > Green Tea > Sencha (`products/departments/green-tea.md`, page plan `tree_parent: /shop/green-tea`).

---

### COLLECTION Template

**Schema Type:** CollectionPage + ItemList + BreadcrumbList + Organization (compact) in `@graph`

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
      "mainEntity": {
        "@id": "[current-url]#itemlist"
      },
      "publisher": {
        "@id": "[site-url]#organization"
      },
      "breadcrumb": {
        "@id": "[current-url]#breadcrumb"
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

Same as CATEGORY, used for curated or seasonal groupings. No page-plan route binds it today.

---

### BUYING-GUIDE Template

**Schema Type:** Article + WebPage + BreadcrumbList + Organization (compact) in `@graph`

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
      "name": "[page-title]",
      "mainEntity": {
        "@id": "[current-url]#article"
      },
      "breadcrumb": {
        "@id": "[current-url]#breadcrumb"
      }
    },
    {
      "@type": "Article",
      "@id": "[current-url]#article",
      "headline": "[headline]",
      "author": {
        "@id": "[site-url]#organization"
      },
      "publisher": {
        "@id": "[site-url]#organization"
      },
      "datePublished": "[date-published]",
      "image": "[image-url]"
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

An ItemList of recommended products may be added when the guide embeds product picks. No page-plan route binds this template today, so the optional ItemList is left out. FAQPage is not used: FAQ rich results stopped 2026-05.

---

### COMPARISON Template

**Schema Type:** Article + WebPage + BreadcrumbList + Organization (compact) in `@graph`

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
      "name": "[page-title]",
      "mainEntity": {
        "@id": "[current-url]#article"
      },
      "breadcrumb": {
        "@id": "[current-url]#breadcrumb"
      }
    },
    {
      "@type": "Article",
      "@id": "[current-url]#article",
      "headline": "[headline]",
      "author": {
        "@id": "[site-url]#organization"
      },
      "publisher": {
        "@id": "[site-url]#organization"
      },
      "datePublished": "[date-published]",
      "image": "[image-url]"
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

No Product schema here: the page compares and does not sell. No page-plan route binds it today.

---

### FUNCTIONAL Template

**Schema Type:** WebPage + BreadcrumbList in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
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
          "name": "[current-page]",
          "item": "[current-url]"
        }
      ]
    }
  ]
}
```

Cart, checkout, account and search results. Apply `<meta name="robots" content="noindex">`. No rich schema except BreadcrumbList. No page-plan route binds it today.

---

## Machine Plan

This artifact carries exactly one marked machine plan block, placed after the prose and before the sources block. The block below is the only machine-read region of this document. The prose and fenced examples above are human documentation only.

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
    "search-url-template",
    "current-url",
    "page-title",
    "product-name",
    "product-description",
    "image-url-1",
    "image-url-2",
    "sku",
    "brand-name",
    "price",
    "currency-code",
    "price-valid-until",
    "category",
    "category-url",
    "current-page",
    "product-url-1",
    "product-url-2",
    "headline",
    "date-published",
    "image-url"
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
          "mainEntity": {
            "@id": "[current-url]#product"
          },
          "publisher": {
            "@id": "[site-url]#organization"
          },
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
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
          "mainEntity": {
            "@id": "[current-url]#itemlist"
          },
          "publisher": {
            "@id": "[site-url]#organization"
          },
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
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
          "mainEntity": {
            "@id": "[current-url]#itemlist"
          },
          "publisher": {
            "@id": "[site-url]#organization"
          },
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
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
          "mainEntity": {
            "@id": "[current-url]#article"
          },
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          }
        },
        {
          "@type": "Article",
          "@id": "[current-url]#article",
          "headline": "[headline]",
          "author": {
            "@id": "[site-url]#organization"
          },
          "publisher": {
            "@id": "[site-url]#organization"
          },
          "datePublished": "[date-published]",
          "image": "[image-url]"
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
          "mainEntity": {
            "@id": "[current-url]#article"
          },
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          }
        },
        {
          "@type": "Article",
          "@id": "[current-url]#article",
          "headline": "[headline]",
          "author": {
            "@id": "[site-url]#organization"
          },
          "publisher": {
            "@id": "[site-url]#organization"
          },
          "datePublished": "[date-published]",
          "image": "[image-url]"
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
        "page-title": "Sencha Green Tea - Fernhollow Tea Co.",
        "category": "Green Tea",
        "current-page": "Sencha"
      }
    }
  }
}
```

---

## Schema Sources

Every top-level graph entity of each planned route's template cites a section of that route or a business record.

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

1. **Self-contained pages:** Every page includes the business entity and page-specific schema in a single `@graph`.
2. **Machine plan:** `templates.<NAME>.graph` is the authoritative entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The organization `@id` is always `[site-url]#organization` (`[site-url]` = `[Home_URL]`).
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity ordering:** Organization first in the `@graph` array, then the referencing entities.
6. **Unknown values:** `[site-url]`, `[current-url]`, `[logo-url]`, `[social-profile-url]`, product URLs, images and SKU are not in the business records. The build fills them. Route tokens set only values the records back.
7. **Validation:** After substituting all placeholders, JSON-encode values and validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for all 7 ecommerce template types, 1 page-plan route bound
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Notes:** The FDA disclosure in `facts/trust.yaml#disclosures` applies to PRODUCT and CATEGORY pages as on-page text. It is not a schema property.
