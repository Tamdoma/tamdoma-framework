---
created: 2026-11-24
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: national
business_type: B2B
business_schema_type: Organization
status: complete
---

# Schema Recommendations: Ledgerline Payroll (national)

> Schema patterns follow `subroutines/planning/national-schema-recommendation.md` (v1.0.2).

## Overview

JSON-LD recommendations for every national template type. Every page carries the Organization entity with its page-specific entities in one `@graph`, so every `@id` reference resolves on the same page. National scope uses `Organization`, never a LocalBusiness subtype.

**Business Type:** B2B (`facts/market.yaml#business_model`)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/national/

| Route | Template | Entities |
|-------|----------|----------|
| / | HOME | Organization (full), WebSite, WebPage, BreadcrumbList |
| /solutions/payroll-processing | SOLUTION | Organization (compact), WebPage, SoftwareApplication, BreadcrumbList |

---

## Self-Contained Schema Pattern

Google reads structured data page by page and cannot resolve cross-page `@id` references. The Organization `@id` stays `[site-url]#organization` on every page. Only its depth changes: full on HOME, compact (name, url) elsewhere.

---

## Schema by Template Type

### HOME Template

**Schema:** Organization (full) + WebSite + WebPage + BreadcrumbList. WebSite carries no SearchAction because the page plan has no site search.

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
      "@id": "[site-url]#webpage",
      "url": "[site-url]",
      "name": "[page-name]",
      "isPartOf": {
        "@id": "[site-url]#website"
      },
      "about": {
        "@id": "[site-url]#organization"
      },
      "breadcrumb": {
        "@id": "[site-url]#breadcrumb"
      }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[site-url]#breadcrumb",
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

### SOLUTION Template

**Schema:** Organization (compact) + WebPage + SoftwareApplication + BreadcrumbList. B2B payroll and HR software (`business/info.md`) maps to SoftwareApplication.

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
      },
      "breadcrumb": {
        "@id": "[current-url]#breadcrumb"
      }
    },
    {
      "@type": "SoftwareApplication",
      "@id": "[current-url]#product",
      "name": "[solution-name]",
      "description": "[solution-description]",
      "url": "[current-url]",
      "applicationCategory": "BusinessApplication",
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

### INDUSTRY Template

**Schema:** Organization (compact) + WebPage with `about` naming the industry + BreadcrumbList. No route uses it yet.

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
      "about": {
        "@type": "Thing",
        "name": "[industry-name]"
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
          "item": "[current-url]"
        }
      ]
    }
  ]
}
```

### RESOURCE Template

**Schema:** Organization (compact) + WebPage + Article + BreadcrumbList. B2B allows the company as author. Use BlogPosting instead of Article for date-driven blog posts. No route uses it yet.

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
          "name": "[parent-name]",
          "item": "[parent-url]"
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

### CASE-STUDY Template

**Schema:** Organization (compact) + WebPage + Article with `about` naming the customer + BreadcrumbList. No route uses it yet.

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
      },
      "about": {
        "@type": "Organization",
        "name": "[customer-name]"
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
          "name": "[parent-name]",
          "item": "[parent-url]"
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

### PRICING Template

**Schema:** Organization (compact) + WebPage + BreadcrumbList. No Product schema on a pricing overview. No route uses it yet.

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

### SECONDARY Templates

**About (SECONDARY-ABOUT):** Organization (compact) + AboutPage + BreadcrumbList. No route uses it yet.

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
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "name": "[page-name]",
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

**Contact (SECONDARY-CONTACT):** Organization (compact, with `contactPoint` mirrored) + ContactPage + BreadcrumbList. No route uses it yet.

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
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "name": "[page-name]",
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

**Other (SECONDARY-OTHER):** Organization (compact) + WebPage + BreadcrumbList for legal, careers and similar pages. No route uses it yet.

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

---

## Notes On Conditional And Omitted Properties

1. **No FAQPage.** FAQ rich results stopped 2026-05. The `faq` sections on both routes get no FAQ schema.
2. **No `offers` on SoftwareApplication.** `facts/trust.yaml#pricing_stance` states per-employee monthly pricing with no amount, and no record holds a price. Add `offers` (Offer with `price` and `priceCurrency`) once a price record exists. Without `offers` and a rating the page is not eligible for the software rich result, but the entity still links the solution to the Organization.
3. **`publisher` instead of `brand`.** `brand` is not a SoftwareApplication property on schema.org, so the Organization link uses `publisher`.
4. **SOLUTION breadcrumb has two levels.** The page plan's `tree_parent` `/solutions` is not a planned route, so the breadcrumb does not link to it.
5. **No AggregateRating or Review.** B2B, and no record holds reviews.
6. **Unfilled tokens.** No business record holds `site-url`, `logo-url` or `social-urls`. These must be supplied in the facts file before build, or the verifier flags them.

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
    "parent-name",
    "parent-url",
    "solution-name",
    "solution-description",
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
          "@id": "[site-url]#webpage",
          "url": "[site-url]",
          "name": "[page-name]",
          "isPartOf": {
            "@id": "[site-url]#website"
          },
          "about": {
            "@id": "[site-url]#organization"
          },
          "breadcrumb": {
            "@id": "[site-url]#breadcrumb"
          }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[site-url]#breadcrumb",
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
          "mainEntity": {
            "@id": "[current-url]#product"
          },
          "breadcrumb": {
            "@id": "[current-url]#breadcrumb"
          }
        },
        {
          "@type": "SoftwareApplication",
          "@id": "[current-url]#product",
          "name": "[solution-name]",
          "description": "[solution-description]",
          "url": "[current-url]",
          "applicationCategory": "BusinessApplication",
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
          "about": {
            "@type": "Thing",
            "name": "[industry-name]"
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
              "name": "[parent-name]",
              "item": "[parent-url]"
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
          },
          "about": {
            "@type": "Organization",
            "name": "[customer-name]"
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
              "name": "[parent-name]",
              "item": "[parent-url]"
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
        "page-name": "Home"
      }
    },
    "/solutions/payroll-processing": {
      "template": "SOLUTION",
      "tokens": {
        "page-name": "Payroll Processing",
        "solution-name": "Payroll Processing",
        "solution-description": "Runs weekly, biweekly and monthly payroll with direct deposit."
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
      "[site-url]#webpage": {
        "section": "hero"
      },
      "[site-url]#breadcrumb": {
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

1. **Self-contained pages:** Every page carries the Organization entity and its page-specific entities in one `@graph`.
2. **Machine plan:** The `## Machine Plan` block is the only machine-read region. Its `templates.<NAME>.graph` is the entity array emitted for routes bound to that template.
3. **Consistent @id:** The Organization `@id` is always `[site-url]#organization`.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity order:** Organization first, then the entities that reference it.
6. **Validation:** After substituting tokens, JSON-encode values and validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 9 national template types, 2 bound routes
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Notes:** Supply `site-url`, `logo-url` and `social-urls` before build. Add `offers` to SOLUTION once a price record exists.
