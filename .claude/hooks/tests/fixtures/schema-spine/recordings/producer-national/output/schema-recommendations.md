---
created: 2026-11-25
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: spine-national
business_type: B2B
business_schema_type: Organization
status: complete
---

# Schema Recommendations: spine-national

> Schema patterns defined in `subroutines/planning/national-schema-recommendation.md`. See that file for the authoritative mapping.

## Overview

This document provides JSON-LD structured data recommendations for each national template type. Every page includes the Organization entity alongside page-specific schemas in a single `@graph` array, so all `@id` references resolve on the same page.

**Business Type:** B2B
**Page Plan:** /.spec/workspaces/schema-spine/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/schema-spine/deliverables/architecture/wireframes/spine-national/

---

## Self-Contained Schema Pattern

Google processes structured data page by page and cannot resolve cross-page `@id` references. Each page carries the Organization entity with the same `@id` (`[site-url]#organization`). Only the property depth varies: full on HOME, compact elsewhere. National scope uses `Organization`, never a LocalBusiness subtype.

---

## Route Bindings

| Route | Page Plan Type | View `template_type` | Bound Template | Primary Schema |
|-------|----------------|----------------------|----------------|----------------|
| / | HOME | HOME | HOME | Organization (full), WebSite |
| /platform/ | SOLUTION | SOLUTION | SOLUTION | SoftwareApplication (B2B SaaS) |
| /about/ | ABOUT | SECONDARY (stem `secondary`) | SECONDARY-ABOUT | AboutPage |
| /contact/ | CONTACT | SECONDARY (stem `secondary-contact`) | SECONDARY-CONTACT | ContactPage |

Both secondary routes share the view `template_type` SECONDARY. The page plan `page_type` (ABOUT, CONTACT) and the view stem pick the SECONDARY sub-template.

---

## Schema by Template Type

### HOME Template

**Schema Type:** Organization (full) + WebSite + WebPage + BreadcrumbList. No SearchAction: no record shows site search.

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
      "about": {
        "@id": "[site-url]#organization"
      },
      "isPartOf": {
        "@id": "[site-url]#website"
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

### SOLUTION Template

**Schema Type:** Organization (compact) + WebPage + BreadcrumbList + SoftwareApplication (B2B SaaS).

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
      "mainEntity": {
        "@id": "[page-url]#product"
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
    },
    {
      "@type": "SoftwareApplication",
      "@id": "[page-url]#product",
      "name": "[solution-name]",
      "description": "[solution-description]",
      "url": "[page-url]",
      "applicationCategory": "BusinessApplication",
      "brand": {
        "@id": "[site-url]#organization"
      }
    }
  ]
}
```

`offers` is left out. The pricing-tiers section shows plan structure, but no business record gives a price. Add an `Offer` with `price` and `priceCurrency` once a price record exists.

---

### INDUSTRY Template

**Schema Type:** Organization (compact) + WebPage (`about` the industry) + BreadcrumbList. No route binds it yet.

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

**Schema Type:** Organization (compact) + WebPage + BreadcrumbList + Article. B2B uses the company as author. Use `BlogPosting` in place of `Article` for date-driven blog posts. No route binds it yet.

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
      "mainEntity": {
        "@id": "[page-url]#article"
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
      "dateModified": "[date-modified]"
    }
  ]
}
```

---

### CASE-STUDY Template

**Schema Type:** Organization (compact) + WebPage + BreadcrumbList + Article (`about` the customer). No route binds it yet.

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
      "mainEntity": {
        "@id": "[page-url]#article"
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
    },
    {
      "@type": "Article",
      "@id": "[page-url]#article",
      "headline": "[headline]",
      "author": {
        "@id": "[site-url]#organization"
      },
      "datePublished": "[date-published]",
      "about": {
        "@type": "Organization",
        "name": "[customer-name]"
      }
    }
  ]
}
```

---

### PRICING Template

**Schema Type:** Organization (compact) + WebPage + BreadcrumbList. No Product schema on a pricing overview. No route binds it yet.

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

---

### SECONDARY Templates

**About Page (SECONDARY-ABOUT):** Organization (compact) + AboutPage + BreadcrumbList.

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

**Contact Page (SECONDARY-CONTACT):** Organization (compact, with the HOME `contactPoint` mirrored plus phone and email from the contact-details section) + ContactPage + BreadcrumbList.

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
        "telephone": "[phone]",
        "email": "[email]",
        "availableLanguage": "English"
      }
    },
    {
      "@type": "ContactPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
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

**Other (SECONDARY-OTHER):** Organization (compact) + WebPage + BreadcrumbList for legal, careers and similar pages. No route binds it yet.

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

---

## Machine Plan

This artifact carries exactly one marked machine plan block, placed after the prose and before the sources block. The block between the marker and its closing fence is the only machine-read region of this document. Prose and the fenced examples above are human documentation only.

Every bound route's `tokens` map carries resolved values for every token its template uses, including `site-url` and `page-url`, so no bracket literal survives substitution. Declared tokens: `site-url`, `business-name`, `logo-url`, `linkedin-url`, `x-url`, `page-url`, `page-name`, `solution-name`, `solution-description`, `industry-name`, `headline`, `date-published`, `date-modified`, `customer-name`, `phone`, `email`.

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
    "linkedin-url",
    "x-url",
    "page-url",
    "page-name",
    "solution-name",
    "solution-description",
    "industry-name",
    "headline",
    "date-published",
    "date-modified",
    "customer-name",
    "phone",
    "email"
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
          "about": {
            "@id": "[site-url]#organization"
          },
          "isPartOf": {
            "@id": "[site-url]#website"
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
          "mainEntity": {
            "@id": "[page-url]#product"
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
        },
        {
          "@type": "SoftwareApplication",
          "@id": "[page-url]#product",
          "name": "[solution-name]",
          "description": "[solution-description]",
          "url": "[page-url]",
          "applicationCategory": "BusinessApplication",
          "brand": {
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
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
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
          "mainEntity": {
            "@id": "[page-url]#article"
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
          "dateModified": "[date-modified]"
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
          "mainEntity": {
            "@id": "[page-url]#article"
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
        },
        {
          "@type": "Article",
          "@id": "[page-url]#article",
          "headline": "[headline]",
          "author": {
            "@id": "[site-url]#organization"
          },
          "datePublished": "[date-published]",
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
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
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
            "telephone": "[phone]",
            "email": "[email]",
            "availableLanguage": "English"
          }
        },
        {
          "@type": "ContactPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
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
  },
  "routes": {
    "/": {
      "template": "HOME",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/",
        "business-name": "Spine Cloud Systems",
        "logo-url": "https://spine.example.com/logo.png",
        "linkedin-url": "https://linkedin.com/company/spinecloudsystems",
        "x-url": "https://x.com/spinecloudsystems"
      }
    },
    "/platform/": {
      "template": "SOLUTION",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/platform/",
        "business-name": "Spine Cloud Systems",
        "page-name": "Platform",
        "solution-name": "Inventory Management Platform",
        "solution-description": "Cloud inventory management platform for mid-market distributors that tracks stock across warehouses."
      }
    },
    "/about/": {
      "template": "SECONDARY-ABOUT",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/about/",
        "business-name": "Spine Cloud Systems",
        "page-name": "About"
      }
    },
    "/contact/": {
      "template": "SECONDARY-CONTACT",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/contact/",
        "business-name": "Spine Cloud Systems",
        "page-name": "Contact",
        "phone": "+1-555-013-5500",
        "email": "sales@spine.example.com"
      }
    }
  }
}
```

---

## Schema Sources

One marked sources block ties every top-level graph entity of each planned route's template to a section of that route or a business record.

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
      "[page-url]#breadcrumb": {
        "section": "hero"
      },
      "[page-url]#product": {
        "section": "feature-grid"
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
        "section": "contact-form"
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

1. **Self-contained pages:** Every page includes the Organization entity and page-specific schema in a single `@graph`.
2. **Machine plan:** `templates.<NAME>.graph` is the entity array downstream tooling emits for routes bound to that template, with the route's `tokens` substituted.
3. **Consistent @id:** The Organization `@id` is `[site-url]#organization` on every page (`https://spine.example.com/#organization`).
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity ordering:** The Organization comes first in each `@graph`, then the entities that reference it.
6. **Compact vs Full:** HOME carries the full Organization (`logo`, `sameAs`, `contactPoint`). Inner pages carry `name` and `url`. The contact page adds the mirrored `contactPoint`.
7. **Validation:** After substitution, JSON-encode values and validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results) or the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for all national template types, 4 routes bound
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Notes:** No FAQPage (FAQ rich results ended 2026-05). No Review or AggregateRating (B2B). SoftwareApplication `offers` waits on a price record.
