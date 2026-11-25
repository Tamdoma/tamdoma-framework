---
created: 2026-11-25
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: national
business_type: B2B
business_schema_type: Organization
status: complete
---

# Schema Recommendations: national

> Schema patterns defined in `subroutines/planning/national-schema-recommendation.md`. See that file for the authoritative mapping.

## Overview

JSON-LD recommendations for every route in the page plan. National scope, so the root entity is `Organization`, never a LocalBusiness subtype. Every page carries the Organization entity in one `@graph` with its page-specific entities, so every `@id` reference resolves on the same page.

**Business Type:** B2B (`facts/market.yaml#business_model`)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/national/

| Route | Template Type | Entities |
|-------|---------------|----------|
| / | HOME | Organization (full), WebSite, WebPage, BreadcrumbList |
| /solutions/payroll-processing | SOLUTION | Organization (compact), WebPage, BreadcrumbList, SoftwareApplication |

---

## Self-Contained Schema Pattern

Google processes structured data page by page and cannot resolve cross-page `@id` references. The Organization `@id` stays `[site-url]#organization` on every page. Only its depth changes: full on HOME, compact (name, url) elsewhere.

---

## Schema by Template Type

### HOME Template

**Schema Type:** Organization (full) + WebSite + WebPage + BreadcrumbList in `@graph`

- WebSite carries no `potentialAction`. No section or record shows site search, so SearchAction is left out.
- `[logo-url]` and `[social-urls]` have no business record. Supply them at build, or drop `logo` and `sameAs` if the client has none.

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
        "[social-urls]"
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
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "name": "[page-name]",
      "breadcrumb": {
        "@id": "[current-url]#breadcrumb"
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

---

### SOLUTION Template

**Schema Type:** Organization (compact) + WebPage + BreadcrumbList + SoftwareApplication in `@graph`

- SoftwareApplication, not Product: B2B and `business/info.md` describes payroll and HR software.
- The provider link is `publisher`, since `brand` is not a SoftwareApplication property.
- No `offers`. `facts/trust.yaml#pricing_stance` gives per-employee monthly pricing with no figures, and no pricing route is planned. Add `offers` only when a record gives a price.
- The breadcrumb has two items. The page plan's `tree_parent` `/solutions` is not a planned route, so linking it would point to a missing page.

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
      "breadcrumb": {
        "@id": "[current-url]#breadcrumb"
      },
      "mainEntity": {
        "@id": "[current-url]#product"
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
          "name": "[page-name]",
          "item": "[current-url]"
        }
      ]
    },
    {
      "@type": "SoftwareApplication",
      "@id": "[current-url]#product",
      "name": "[page-name]",
      "description": "[page-description]",
      "url": "[current-url]",
      "applicationCategory": "BusinessApplication",
      "publisher": {
        "@id": "[site-url]#organization"
      }
    }
  ]
}
```

---

### Other National Template Types

No planned route binds these yet. Their graphs are in the machine plan below so later routes can bind them.

| Template | Primary Entity | Notes |
|----------|----------------|-------|
| INDUSTRY | WebPage | `about` names the industry |
| RESOURCE | Article | Company author (B2B), `headline`, dates |
| CASE-STUDY | Article | `about` names the customer |
| PRICING | WebPage | No Product schema on a pricing overview |
| SECONDARY-ABOUT | AboutPage | `about` points to the Organization on the same page |
| SECONDARY-CONTACT | ContactPage | Organization carries `contactPoint` |
| SECONDARY-OTHER | WebPage | Legal, careers and similar |

FAQPage is not used anywhere: FAQ rich results stopped in 2026-05. The home `faq` section stays plain content.

---

## Machine Plan

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "national-schema-recommendation@1.0.2",
  "tokens": [
    "site-url",
    "business-name",
    "logo-url",
    "social-urls",
    "current-url",
    "page-name",
    "page-description",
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
            "[social-urls]"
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
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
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
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          },
          "mainEntity": {
            "@id": "[current-url]#product"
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
              "name": "[page-name]",
              "item": "[current-url]"
            }
          ]
        },
        {
          "@type": "SoftwareApplication",
          "@id": "[current-url]#product",
          "name": "[page-name]",
          "description": "[page-description]",
          "url": "[current-url]",
          "applicationCategory": "BusinessApplication",
          "publisher": {
            "@id": "[site-url]#organization"
          }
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
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          },
          "about": {
            "@type": "Thing",
            "name": "[industry-name]"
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
              "name": "[page-name]",
              "item": "[current-url]"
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
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          },
          "mainEntity": {
            "@id": "[current-url]#article"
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
              "name": "[page-name]",
              "item": "[current-url]"
            }
          ]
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
          "dateModified": "[date-modified]",
          "mainEntityOfPage": {
            "@id": "[current-url]#webpage"
          }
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
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          },
          "mainEntity": {
            "@id": "[current-url]#article"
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
              "name": "[page-name]",
              "item": "[current-url]"
            }
          ]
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
          "dateModified": "[date-modified]",
          "mainEntityOfPage": {
            "@id": "[current-url]#webpage"
          },
          "about": {
            "@type": "Organization",
            "name": "[customer-name]"
          }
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
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          },
          "about": {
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
              "name": "[page-name]",
              "item": "[current-url]"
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
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          },
          "about": {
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
              "name": "[page-name]",
              "item": "[current-url]"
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
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          },
          "about": {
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
              "name": "[page-name]",
              "item": "[current-url]"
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
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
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
        "business-name": "Ledgerline Payroll",
        "page-name": "Home"
      }
    },
    "/solutions/payroll-processing": {
      "template": "SOLUTION",
      "tokens": {
        "business-name": "Ledgerline Payroll",
        "page-name": "Payroll Processing",
        "page-description": "Runs weekly, biweekly and monthly payroll with direct deposit."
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
      "[current-url]#webpage": {
        "section": "hero"
      },
      "[current-url]#breadcrumb": {
        "section": "hero"
      }
    },
    "/solutions/payroll-processing": {
      "[site-url]#organization": {
        "fact": "business/info.md"
      },
      "[current-url]#webpage": {
        "section": "hero"
      },
      "[current-url]#breadcrumb": {
        "section": "hero"
      },
      "[current-url]#product": {
        "section": "feature-grid"
      }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** each page emits its bound template's `@graph` in one `<script type="application/ld+json">` within `<head>`.
2. **Machine plan:** `templates.<NAME>.graph` is the entity array the build emits for routes bound to that template.
3. **Consistent @id:** the Organization `@id` is always `[site-url]#organization`.
4. **Entity ordering:** Organization first, then the entities that reference it.
5. **Tokens without a record:** `site-url`, `current-url`, `logo-url` and `social-urls` have no business record. The build supplies `site-url` and derives `current-url` from it.
6. **Validation:** after substituting tokens, JSON-encode values and validate with [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 2 planned routes and 9 national template types
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Notes:** The SoftwareApplication carries no `offers`, so it is not eligible for software rich results until a price is recorded.
