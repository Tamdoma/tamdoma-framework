---
created: 2026-11-17
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: spine-national
business_type: B2B
business_schema_type: Organization
status: complete
---

# Schema Recommendations: spine-national

> Schema patterns follow `subroutines/planning/national-schema-recommendation.md` (v1.0.2), national scope.

## Overview

JSON-LD recommendations for Spine Cloud Systems, a B2B SaaS company with no local storefront. The root entity is `Organization`, never `LocalBusiness`. Every page carries the organization in one `@graph` array, so every `@id` reference resolves on the same page.

**Business Type:** B2B
**Page Plan:** /.spec/workspaces/schema-spine/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/schema-spine/deliverables/architecture/wireframes/spine-national/

| Route | View template_type | Bound template | Primary schema |
|-------|--------------------|----------------|----------------|
| / | HOME | HOME | Organization (full), WebSite |
| /platform/ | SOLUTION | SOLUTION | SoftwareApplication |
| /about/ | SECONDARY (stem secondary) | SECONDARY-ABOUT | AboutPage |
| /contact/ | SECONDARY (stem secondary-contact) | SECONDARY-CONTACT | ContactPage |

---

## Self-Contained Schema Pattern

Google reads structured data page by page and cannot follow cross-page `@id` references. Each page therefore defines the organization next to its page entities. The organization `@id` is always `[site-url]#organization`. Only its depth changes: full on HOME, compact (name, url) elsewhere.

## Reference IDs

| ID pattern | Entity | Defined on |
|------------|--------|-----------|
| `[site-url]#organization` | Organization | Every page |
| `[site-url]#website` | WebSite | HOME only |
| `[page-url]#webpage` | WebPage or subtype | Every page |
| `[page-url]#breadcrumb` | BreadcrumbList | Every page |
| `[page-url]#product` | SoftwareApplication | SOLUTION |
| `[page-url]#article` | Article | RESOURCE, CASE-STUDY |

`[site-url]` is the homepage URL with its trailing slash (`https://spine.example.com/`). `[page-url]` is the current page's absolute URL.

---

## Schema by Template Type

### HOME

Full Organization (logo, sameAs, contactPoint), WebSite, WebPage and a one-item BreadcrumbList. WebSite carries no `potentialAction` SearchAction: the wireframes plan no site search.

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
        "[linkedin-url]",
        "[x-url]"
      ],
      "contactPoint": {
        "@type": "ContactPoint",
        "contactType": "customer service",
        "availableLanguage": "English"
      }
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

### SOLUTION

B2B SaaS, so the primary entity is `SoftwareApplication`, not `Product`. `brand` points at the organization on the same page. The breadcrumb has two levels because the page plan gives `/platform/` no parent.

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
      "breadcrumb": {
        "@id": "[page-url]#breadcrumb"
      }
    },
    {
      "@type": "SoftwareApplication",
      "@id": "[page-url]#product",
      "name": "[product-name]",
      "description": "[product-description]",
      "url": "[page-url]",
      "applicationCategory": "BusinessApplication",
      "brand": {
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

### INDUSTRY (no planned route)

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
      "about": {
        "@type": "Thing",
        "name": "[industry-name]"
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
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "[parent-name]",
          "item": "[parent-url]"
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": "[page-name]",
          "item": "[page-url]"
        }
      ]
    }
  ]
}
```

### RESOURCE (no planned route)

Use `Article` for evergreen pillar guides. Switch `@type` to `BlogPosting` for date-driven posts. Company authorship is acceptable for B2B.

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
      "breadcrumb": {
        "@id": "[page-url]#breadcrumb"
      }
    },
    {
      "@type": "Article",
      "@id": "[page-url]#article",
      "headline": "[headline]",
      "author": {
        "@id": "[site-url]#organization"
      },
      "publisher": {
        "@id": "[site-url]#organization"
      },
      "datePublished": "[date-published]",
      "dateModified": "[date-modified]",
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
          "name": "[parent-name]",
          "item": "[parent-url]"
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": "[page-name]",
          "item": "[page-url]"
        }
      ]
    }
  ]
}
```

### CASE-STUDY (no planned route)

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
      "breadcrumb": {
        "@id": "[page-url]#breadcrumb"
      }
    },
    {
      "@type": "Article",
      "@id": "[page-url]#article",
      "headline": "[headline]",
      "author": {
        "@id": "[site-url]#organization"
      },
      "publisher": {
        "@id": "[site-url]#organization"
      },
      "datePublished": "[date-published]",
      "dateModified": "[date-modified]",
      "mainEntityOfPage": {
        "@id": "[page-url]#webpage"
      },
      "about": {
        "@type": "Thing",
        "name": "[customer-name]"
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
          "name": "[parent-name]",
          "item": "[parent-url]"
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": "[page-name]",
          "item": "[page-url]"
        }
      ]
    }
  ]
}
```

### PRICING (no planned route)

No `Product` schema on a pricing overview page: it describes no single product.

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
          "name": "[parent-name]",
          "item": "[parent-url]"
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": "[page-name]",
          "item": "[page-url]"
        }
      ]
    }
  ]
}
```

### SECONDARY-ABOUT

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
      "@type": "AboutPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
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

### SECONDARY-CONTACT

The organization carries `contactPoint` here, mirroring HOME.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "[business-name]",
      "url": "[site-url]",
      "contactPoint": {
        "@type": "ContactPoint",
        "contactType": "customer service",
        "availableLanguage": "English"
      }
    },
    {
      "@type": "ContactPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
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

### SECONDARY-OTHER (no planned route)

For legal, careers and similar pages.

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
          "name": "[parent-name]",
          "item": "[parent-url]"
        },
        {
          "@type": "ListItem",
          "position": 3,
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

The block below is the only machine-read region of this document. Each route's `tokens` map is stamped with resolved values for every token its bound template uses, including `site-url` and `page-url`, so no bracket literal survives on a planned route.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "national-schema-recommendation@1.0.2",
  "tokens": [
    "site-url",
    "page-url",
    "business-name",
    "logo-url",
    "linkedin-url",
    "x-url",
    "page-name",
    "product-name",
    "product-description",
    "parent-name",
    "parent-url",
    "industry-name",
    "headline",
    "date-published",
    "date-modified",
    "customer-name"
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
            "[linkedin-url]",
            "[x-url]"
          ],
          "contactPoint": {
            "@type": "ContactPoint",
            "contactType": "customer service",
            "availableLanguage": "English"
          }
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
    "SOLUTION": {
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
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          }
        },
        {
          "@type": "SoftwareApplication",
          "@id": "[page-url]#product",
          "name": "[product-name]",
          "description": "[product-description]",
          "url": "[page-url]",
          "applicationCategory": "BusinessApplication",
          "brand": {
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
    "INDUSTRY": {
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
          "about": {
            "@type": "Thing",
            "name": "[industry-name]"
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
            },
            {
              "@type": "ListItem",
              "position": 2,
              "name": "[parent-name]",
              "item": "[parent-url]"
            },
            {
              "@type": "ListItem",
              "position": 3,
              "name": "[page-name]",
              "item": "[page-url]"
            }
          ]
        }
      ]
    },
    "RESOURCE": {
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
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          }
        },
        {
          "@type": "Article",
          "@id": "[page-url]#article",
          "headline": "[headline]",
          "author": {
            "@id": "[site-url]#organization"
          },
          "publisher": {
            "@id": "[site-url]#organization"
          },
          "datePublished": "[date-published]",
          "dateModified": "[date-modified]",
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
              "name": "[parent-name]",
              "item": "[parent-url]"
            },
            {
              "@type": "ListItem",
              "position": 3,
              "name": "[page-name]",
              "item": "[page-url]"
            }
          ]
        }
      ]
    },
    "CASE-STUDY": {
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
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          }
        },
        {
          "@type": "Article",
          "@id": "[page-url]#article",
          "headline": "[headline]",
          "author": {
            "@id": "[site-url]#organization"
          },
          "publisher": {
            "@id": "[site-url]#organization"
          },
          "datePublished": "[date-published]",
          "dateModified": "[date-modified]",
          "mainEntityOfPage": {
            "@id": "[page-url]#webpage"
          },
          "about": {
            "@type": "Thing",
            "name": "[customer-name]"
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
              "name": "[parent-name]",
              "item": "[parent-url]"
            },
            {
              "@type": "ListItem",
              "position": 3,
              "name": "[page-name]",
              "item": "[page-url]"
            }
          ]
        }
      ]
    },
    "PRICING": {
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
              "name": "[parent-name]",
              "item": "[parent-url]"
            },
            {
              "@type": "ListItem",
              "position": 3,
              "name": "[page-name]",
              "item": "[page-url]"
            }
          ]
        }
      ]
    },
    "SECONDARY-ABOUT": {
      "graph": [
        {
          "@type": "Organization",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "url": "[site-url]"
        },
        {
          "@type": "AboutPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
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
    "SECONDARY-CONTACT": {
      "graph": [
        {
          "@type": "Organization",
          "@id": "[site-url]#organization",
          "name": "[business-name]",
          "url": "[site-url]",
          "contactPoint": {
            "@type": "ContactPoint",
            "contactType": "customer service",
            "availableLanguage": "English"
          }
        },
        {
          "@type": "ContactPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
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
    "SECONDARY-OTHER": {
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
              "name": "[parent-name]",
              "item": "[parent-url]"
            },
            {
              "@type": "ListItem",
              "position": 3,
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
        "business-name": "Spine Cloud Systems",
        "page-url": "https://spine.example.com/",
        "page-name": "Home",
        "logo-url": "https://spine.example.com/logo.png",
        "linkedin-url": "https://linkedin.com/company/spinecloudsystems",
        "x-url": "https://x.com/spinecloudsystems"
      }
    },
    "/platform/": {
      "template": "SOLUTION",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "business-name": "Spine Cloud Systems",
        "page-url": "https://spine.example.com/platform/",
        "page-name": "Inventory Management Platform",
        "product-name": "Inventory Management Platform",
        "product-description": "Spine Cloud Systems builds a cloud inventory management platform for mid-market distributors."
      }
    },
    "/about/": {
      "template": "SECONDARY-ABOUT",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "business-name": "Spine Cloud Systems",
        "page-url": "https://spine.example.com/about/",
        "page-name": "About"
      }
    },
    "/contact/": {
      "template": "SECONDARY-CONTACT",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "business-name": "Spine Cloud Systems",
        "page-url": "https://spine.example.com/contact/",
        "page-name": "Contact"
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
        "section": "hero"
      }
    },
    "/platform/": {
      "[site-url]#organization": {
        "fact": "business/info.md"
      },
      "[page-url]#webpage": {
        "section": "hero"
      },
      "[page-url]#product": {
        "section": "feature-grid"
      },
      "[page-url]#breadcrumb": {
        "section": "hero"
      }
    },
    "/about/": {
      "[site-url]#organization": {
        "fact": "business/info.md"
      },
      "[page-url]#webpage": {
        "section": "company-story"
      },
      "[page-url]#breadcrumb": {
        "section": "company-story"
      }
    },
    "/contact/": {
      "[site-url]#organization": {
        "fact": "business/info.md"
      },
      "[page-url]#webpage": {
        "section": "contact-details"
      },
      "[page-url]#breadcrumb": {
        "section": "contact-details"
      }
    }
  }
}
```

---

## Implementation Notes

1. Place one `<script type="application/ld+json">` holding the route's `@graph` in `<head>`.
2. Keep the organization first in each `@graph`, then the entities that reference it.
3. Never change the organization `@id` per page.
4. JSON-encode every substituted value and validate with Google Rich Results Test or validator.schema.org before deploy.
5. No FAQPage anywhere: FAQ rich results stopped 2026-05.
6. No Review or AggregateRating: B2B review markup is avoided.

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 9 national template types, 4 planned routes bound
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Notes:** The SOLUTION SoftwareApplication carries no `offers` because the business records hold no price. Google needs `offers.price` (or a rating) for a software rich result. Add `offers` once the pricing-tiers content has real prices in the business records.
