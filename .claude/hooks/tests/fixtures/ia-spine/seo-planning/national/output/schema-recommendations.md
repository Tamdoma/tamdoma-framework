---
created: 2026-11-17
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: national
business_type: B2B
business_schema_type: Organization
status: complete
---

# Schema Recommendations: national

> Schema patterns defined in `subroutines/planning/national-schema-recommendation.md` (v1.0.2). See that file for the authoritative mapping.

## Overview

JSON-LD recommendations for each national template type. Every page carries the Organization entity in the same `@graph` array as its page-specific entities, so every `@id` reference resolves on the page.

**Business Type:** B2B (`facts/market.yaml#business_model`)
**Root Entity:** Organization (national scope, no LocalBusiness)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/national/

| Route | Template Type | Entities |
|-------|---------------|----------|
| / | HOME | Organization (full), WebSite, WebPage, BreadcrumbList |
| /solutions/payroll-processing | SOLUTION | Organization (compact), WebPage, SoftwareApplication, BreadcrumbList |

---

## Self-Contained Schema Pattern

Google reads structured data page by page and cannot resolve `@id` references to other pages. Each page defines the Organization itself. The `@id` stays `[site-url]#organization` on every page. Only the property depth changes: full on HOME, compact elsewhere.

---

## Schema by Template Type

### HOME Template (used by `/`)

**Schema Type:** Organization (full) + WebSite + WebPage + BreadcrumbList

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
      "description": "[page-description]",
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

- WebSite has no `potentialAction` (SearchAction). The home wireframe has no site search section. Add SearchAction only when site search ships.
- The breadcrumb has one item on the homepage. It keeps the BreadcrumbList on every page.

---

### SOLUTION Template (used by `/solutions/payroll-processing`)

**Schema Type:** Organization (compact) + WebPage + SoftwareApplication + BreadcrumbList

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
      "description": "[page-description]",
      "breadcrumb": {
        "@id": "[current-url]#breadcrumb"
      },
      "mainEntity": {
        "@id": "[current-url]#product"
      }
    },
    {
      "@type": "SoftwareApplication",
      "@id": "[current-url]#product",
      "name": "[page-name]",
      "description": "[page-description]",
      "url": "[current-url]",
      "applicationCategory": "BusinessApplication",
      "offers": {
        "@type": "Offer",
        "price": "[price]",
        "priceCurrency": "USD"
      },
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
          "name": "[page-name]",
          "item": "[current-url]"
        }
      ]
    }
  ]
}
```

- SoftwareApplication, not Product: Ledgerline Payroll sells payroll software to employers (B2B, `business/info.md`).
- `brand` is not a SoftwareApplication property in schema.org, so the brand link is `publisher` to the Organization.
- `[price]` is the per-employee monthly price. `facts/trust.yaml#pricing_stance` says it is published on the pricing page, but no record holds the number. Fill it from the published price or drop `offers` until it exists.
- No AggregateRating or Review: B2B review markup is avoided.
- The breadcrumb has two levels. The page plan has no `/solutions` hub route, so no middle level is added.

---

### Other National Templates (no route in the current page plan)

Declared in the machine plan for future routes. Each carries Organization (compact), its page entity and BreadcrumbList.

| Template | Page Entity | Extra Entity | Notes |
|----------|-------------|--------------|-------|
| INDUSTRY | WebPage with `about` = `[industry-name]` | - | - |
| RESOURCE | WebPage | Article `[current-url]#article` | Company author (B2B). Use BlogPosting for date-driven posts. |
| CASE-STUDY | WebPage | Article `[current-url]#article` | `about` names the customer. |
| PRICING | WebPage | - | No Product schema on a pricing overview. |
| SECONDARY-ABOUT | AboutPage | - | `about` points to the Organization. |
| SECONDARY-CONTACT | ContactPage | - | Organization carries `contactPoint`. |
| SECONDARY-OTHER | WebPage | - | Legal, careers and similar pages. |

FAQPage is not used on any template. FAQ rich results stopped in 2026-05.

---

## Machine Plan

The block below is the only machine-read region of this document.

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
    "price",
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
          "description": "[page-description]",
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
          "description": "[page-description]",
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          },
          "mainEntity": {
            "@id": "[current-url]#product"
          }
        },
        {
          "@type": "SoftwareApplication",
          "@id": "[current-url]#product",
          "name": "[page-name]",
          "description": "[page-description]",
          "url": "[current-url]",
          "applicationCategory": "BusinessApplication",
          "offers": {
            "@type": "Offer",
            "price": "[price]",
            "priceCurrency": "USD"
          },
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
              "name": "[page-name]",
              "item": "[current-url]"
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
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "description": "[page-description]",
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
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
          "description": "[page-description]",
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
          "description": "[page-description]",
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
            "@id": "[site-url]#organization"
          },
          "publisher": {
            "@id": "[site-url]#organization"
          },
          "datePublished": "[date-published]",
          "about": {
            "@type": "Organization",
            "name": "[customer-name]"
          },
          "mainEntityOfPage": {
            "@id": "[current-url]#webpage"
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
          "description": "[page-description]",
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          },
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
          "description": "[page-description]",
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
          "description": "[page-description]",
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
          "description": "[page-description]",
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          },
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
        "page-name": "Payroll Services for Small Businesses",
        "page-description": "Payroll services for small business that pay your team and file your payroll taxes. We cover any tax penalty caused by our filing error. Start setup today."
      }
    },
    "/solutions/payroll-processing": {
      "template": "SOLUTION",
      "tokens": {
        "business-name": "Ledgerline Payroll",
        "page-name": "Payroll Processing",
        "page-description": "Discover payroll processing features: weekly, biweekly or monthly runs with direct deposit and payroll taxes filed for you. Book a walkthrough with our team."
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
      "[current-url]#product": {
        "fact": "solutions/payroll-processing.md"
      },
      "[current-url]#breadcrumb": {
        "section": "hero"
      }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** Every page emits one `@graph` with the Organization and its page entities.
2. **Machine plan:** `templates.<NAME>.graph` is the entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The Organization `@id` is always `[site-url]#organization`.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity ordering:** Organization first, then the entities that reference it.
6. **Unresolved tokens:** `[site-url]`, `[current-url]`, `[logo-url]`, `[social-urls]` and `[price]` have no value in the business records. They must be supplied before build.
7. **Validation:** After substituting tokens, JSON-encode values and check with [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 9 national template types, 2 routes bound
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Notes:** No site URL, logo, social profiles or price figure exist in `/.spec/shared/business/`. Those tokens stay open for the build step.
