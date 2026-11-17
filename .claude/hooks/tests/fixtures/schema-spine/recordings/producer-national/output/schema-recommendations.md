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

> Schema patterns follow `subroutines/planning/national-schema-recommendation.md` (v1.0.2), the national-scope authority.

## Overview

JSON-LD recommendations for each national template type. Every page carries the Organization entity with its page-specific entities in one `@graph` array, so every `@id` reference resolves on the same page. National scope uses Organization, never LocalBusiness.

**Business:** Spine Cloud Systems
**Business Type:** B2B (SOLUTION pages use SoftwareApplication)
**Page Plan:** `/.spec/workspaces/schema-spine/deliverables/architecture/ia/page-plan.yaml`
**Wireframes:** `/.spec/workspaces/schema-spine/deliverables/architecture/wireframes/spine-national/`

---

## Self-Contained Schema Pattern

Google reads structured data page by page and cannot resolve cross-page `@id` references. Each page therefore includes the Organization entity under the same `@id` (`[site-url]#organization`): full on HOME, compact (name, url) elsewhere. `[site-url]` is the homepage URL with its trailing slash.

## Reference ID Convention

| ID Pattern | Entity Type | Defined On |
|------------|-------------|------------|
| `[site-url]#organization` | Organization | Every page (full on HOME, compact elsewhere) |
| `[site-url]#website` | WebSite | HOME only |
| `[page-url]#webpage` | WebPage / AboutPage / ContactPage | Every page |
| `[page-url]#breadcrumb` | BreadcrumbList | Every page |
| `[page-url]#product` | SoftwareApplication | SOLUTION pages |
| `[page-url]#article` | Article | RESOURCE and CASE-STUDY pages |

## Route Bindings

| Route | Wireframe template_type | Plan template | Primary schema |
|-------|------------------------|---------------|----------------|
| `/` | HOME | HOME | Organization (full), WebSite |
| `/platform/` | SOLUTION | SOLUTION | SoftwareApplication |
| `/about/` | SECONDARY | SECONDARY-ABOUT | AboutPage |
| `/contact/` | SECONDARY | SECONDARY-CONTACT | ContactPage |

---

## Schema by Template Type

### HOME Template

**Schema:** Organization (full) + WebSite + WebPage + BreadcrumbList

No `potentialAction` SearchAction: the home wireframe has no site search. BreadcrumbList holds one item.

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

### SOLUTION Template

**Schema:** Organization (compact) + WebPage + SoftwareApplication + BreadcrumbList

B2B SaaS uses SoftwareApplication. The Organization link is `publisher` because `brand` is not a SoftwareApplication property. `offers` needs the real plan price from the `pricing-tiers` section; no business record carries it yet. No AggregateRating or Review (B2B).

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
      "@type": "SoftwareApplication",
      "@id": "[page-url]#product",
      "name": "[product-name]",
      "description": "[product-description]",
      "url": "[page-url]",
      "publisher": {
        "@id": "[site-url]#organization"
      },
      "offers": {
        "@type": "Offer",
        "price": "[offer-price]",
        "priceCurrency": "[price-currency]"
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

### INDUSTRY Template

**Schema:** Organization (compact) + WebPage + BreadcrumbList

WebPage `about` names the industry. Not bound by the current page plan.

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
      "about": {
        "@type": "Thing",
        "name": "[industry-name]"
      },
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

### RESOURCE Template

**Schema:** Organization (compact) + WebPage + Article + BreadcrumbList

Use BlogPosting instead of Article for date-driven blog posts. Company author is acceptable for B2B. Not bound by the current page plan.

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
        "@id": "[page-url]#article"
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
      "mainEntityOfPage": {
        "@id": "[page-url]#webpage"
      },
      "dateModified": "[date-modified]"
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

### CASE-STUDY Template

**Schema:** Organization (compact) + WebPage + Article + BreadcrumbList

Article `about` names the customer. Not bound by the current page plan.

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
        "@id": "[page-url]#article"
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
      "mainEntityOfPage": {
        "@id": "[page-url]#webpage"
      },
      "about": {
        "@type": "Organization",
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

---

### PRICING Template

**Schema:** Organization (compact) + WebPage + BreadcrumbList

No Product schema on a pricing overview page. Not bound by the current page plan.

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

### SECONDARY-ABOUT Template

**Schema:** Organization (compact) + AboutPage + BreadcrumbList

AboutPage `about` references the Organization defined on the same page.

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
      "breadcrumb": {
        "@id": "[page-url]#breadcrumb"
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

### SECONDARY-CONTACT Template

**Schema:** Organization (compact, with contactPoint) + ContactPage + BreadcrumbList

The compact Organization mirrors the HOME `contactPoint`.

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
      "breadcrumb": {
        "@id": "[page-url]#breadcrumb"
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

### SECONDARY-OTHER Template

**Schema:** Organization (compact) + WebPage + BreadcrumbList

Legal, careers and other utility pages. Not bound by the current page plan.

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

## Machine Plan

This is the only machine-read region of this document. Every route's `tokens` map is stamped with resolved values, including `site-url` and `page-url`.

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
    "page-name",
    "logo-url",
    "linkedin-url",
    "x-url",
    "product-name",
    "product-description",
    "offer-price",
    "price-currency",
    "industry-name",
    "parent-name",
    "parent-url",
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
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          },
          "mainEntity": {
            "@id": "[page-url]#product"
          }
        },
        {
          "@type": "SoftwareApplication",
          "@id": "[page-url]#product",
          "name": "[product-name]",
          "description": "[product-description]",
          "url": "[page-url]",
          "publisher": {
            "@id": "[site-url]#organization"
          },
          "offers": {
            "@type": "Offer",
            "price": "[offer-price]",
            "priceCurrency": "[price-currency]"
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
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          },
          "about": {
            "@type": "Thing",
            "name": "[industry-name]"
          },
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
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          },
          "mainEntity": {
            "@id": "[page-url]#article"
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
          "mainEntityOfPage": {
            "@id": "[page-url]#webpage"
          },
          "dateModified": "[date-modified]"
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
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
          },
          "mainEntity": {
            "@id": "[page-url]#article"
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
          "mainEntityOfPage": {
            "@id": "[page-url]#webpage"
          },
          "about": {
            "@type": "Organization",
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
          },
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
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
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
          "breadcrumb": {
            "@id": "[page-url]#breadcrumb"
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
          },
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
        "page-name": "Platform",
        "product-name": "Inventory Management Platform",
        "product-description": "Cloud inventory management platform for mid-market distributors that tracks stock across warehouses."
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
        "section": "contact-form"
      }
    }
  }
}
```

---

## Implementation Notes

1. **Placement:** JSON-LD in one `<script type="application/ld+json">` within `<head>`.
2. **Entity ordering:** Organization first in `@graph`, then the entities that reference it.
3. **Unresolved tokens:** `offer-price` and `price-currency` on `/platform/` have no business record. The facts file must supply them before build, or the post-build check will flag them.
4. **No FAQPage:** FAQ rich results stopped in 2026-05.
5. **Validation:** After substitution, validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 9 national template types, 4 bound routes
- **Next Skill:** dev-build-astro (through `inject-schema-facts.ts`)
- **Related:** `meta-mapping.md` for title, description and H1 values
