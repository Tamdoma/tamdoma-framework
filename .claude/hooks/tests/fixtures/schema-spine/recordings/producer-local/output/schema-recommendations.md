---
created: 2026-11-25
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: spine-local
business_type: SAB
business_schema_type: Plumber
status: complete
---

# Schema Recommendations: spine-local

> Schema patterns defined in `subroutines/planning/schema-recommendation.md`. See that file for the authoritative templates.

## Overview

This document provides JSON-LD structured data recommendations for each template type. Every page includes the organization entity alongside page-specific schemas in a single `@graph` array, ensuring all `@id` references resolve on the same page.

**Business Type:** SAB (office `harrison`, `office_type: sab`)
**Page Plan:** /.spec/workspaces/schema-spine/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/schema-spine/deliverables/architecture/wireframes/spine-local/

---

## Self-Contained Schema Pattern

Google processes structured data page-by-page. Cross-page `@id` references are dangling pointers that Google cannot resolve, so each page includes the organization entity alongside its page-specific schema. The organization `@id` stays `[site-url]#organization` on every page (`https://spine.example.com/#organization`). Only the property depth varies: full on HOME, compact elsewhere.

---

## Route Bindings

| Route | View template_type | Stem | Bound template | Page schema |
|-------|--------------------|------|----------------|-------------|
| / | HOME | home | HOME-NO-GEO | Plumber (full) + WebPage |
| /services/drain-cleaning/ | SERVICE | service | SERVICE-NO-GEO | Plumber (compact) + Service (areaServed City: Harrison) |
| /contact/ | SECONDARY | secondary-contact | SECONDARY-CONTACT-NO-GEO | Plumber (compact) + ContactPage |
| /thank-you/ | SECONDARY | secondary | SECONDARY-OTHER-NO-GEO | Plumber (compact) + WebPage |

Every route binds a `-NO-GEO` variant because the only office, `harrison`, has `coordinates: null` in `facts/office-coordinates.yaml`. No route carries `geo`, so `lat` and `long` are not plan tokens.

`/thank-you/` is a SECONDARY page that is neither About nor Contact. It uses `SECONDARY-OTHER`, which is the documented Page template (D) with `@type: WebPage`.

Every route's `tokens` carry the resolved `site-url` (`https://spine.example.com/`, from `business/info.md` `website`) and `page-url` (the route on that origin). The service route also carries `service-name`, `area-name` and its Service description.

---

## Schema by Template Type

The `templates` map in the Machine Plan is the authoritative entity array per template. Summary:

| Template | Entities |
|----------|----------|
| HOME | Plumber full (`[site-url]#organization`) + WebPage (`[site-url]#webpage`) |
| LOCATION | Plumber branch (`[page-url]#location`) with inlined parentOrganization + WebPage |
| SERVICE | Plumber compact + Service (areaServed City) |
| SERVICE-LOCATION | Plumber compact + Service (areaServed City) |
| SERVICE-AREA | Plumber compact without geo + Service (areaServed AdministrativeArea) |
| SERVICE-AREA-COMBO | Plumber compact without geo + Service (areaServed AdministrativeArea array) |
| CUSTOM | Plumber compact + WebPage |
| SECONDARY-ABOUT | Plumber compact + AboutPage |
| SECONDARY-CONTACT | Plumber compact + ContactPage |
| SECONDARY-OTHER | Plumber compact + WebPage |
| `*-NO-GEO` | The base template with every `geo` key removed (emitted only for bound templates) |

Resolved example for `/services/drain-cleaning/` (business values from `business/info.md`):

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Plumber",
      "@id": "https://spine.example.com/#organization",
      "name": "Spine Plumbing Co",
      "url": "https://spine.example.com/",
      "telephone": "+1-555-013-4477",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "12 Foundry Row",
        "addressLocality": "Harrison",
        "addressRegion": "OH",
        "postalCode": "45030"
      }
    },
    {
      "@type": "Service",
      "@id": "https://spine.example.com/services/drain-cleaning/#service",
      "name": "Drain Cleaning",
      "provider": { "@id": "https://spine.example.com/#organization" },
      "areaServed": { "@type": "City", "name": "Harrison" },
      "description": "Scheduled drain cleaning from Spine Plumbing Co that clears blocked drains for Harrison homes and shops."
    }
  ]
}
```

---

## Machine Plan

This artifact carries exactly one marked machine plan block, placed after the prose and before the sources block. The block between the marker and its closing fence is the only machine-read region of this document.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "schema-recommendation@1.0.4",
  "tokens": [
    "site-url",
    "business-name",
    "business-description",
    "phone",
    "email",
    "street",
    "city",
    "state",
    "zip",
    "opens",
    "closes",
    "facebook-url",
    "instagram-url",
    "price-range",
    "logo-url",
    "page-url",
    "location",
    "service-name",
    "area-name",
    "15-20-word-declarative-description",
    "area-name-1",
    "area-name-2"
  ],
  "templates": {
    "HOME": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "description": "[Business description]",
          "url": "[site-url]",
          "telephone": "[Phone]",
          "email": "[Email]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]",
            "addressCountry": "US"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": "[LAT]",
            "longitude": "[LONG]"
          },
          "openingHoursSpecification": [
            {
              "@type": "OpeningHoursSpecification",
              "dayOfWeek": [
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday"
              ],
              "opens": "[Opens]",
              "closes": "[Closes]"
            }
          ],
          "sameAs": [
            "[Facebook_URL]",
            "[Instagram_URL]"
          ],
          "priceRange": "[Price Range]",
          "logo": {
            "@type": "ImageObject",
            "url": "[Logo_URL]"
          }
        },
        {
          "@type": "WebPage",
          "@id": "[site-url]#webpage",
          "url": "[site-url]",
          "mainEntity": {
            "@id": "[site-url]#organization"
          }
        }
      ]
    },
    "LOCATION": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[page-url]#location",
          "name": "[Business Name] - [Location]",
          "url": "[page-url]",
          "parentOrganization": {
            "@type": "Plumber",
            "@id": "[site-url]#organization",
            "name": "[Business Name]",
            "url": "[site-url]",
            "telephone": "[Phone]"
          },
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": "[LAT]",
            "longitude": "[LONG]"
          }
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "mainEntity": {
            "@id": "[page-url]#location"
          }
        }
      ]
    },
    "SERVICE": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": "[LAT]",
            "longitude": "[LONG]"
          }
        },
        {
          "@type": "Service",
          "@id": "[page-url]#service",
          "name": "[Service Name]",
          "provider": {
            "@id": "[site-url]#organization"
          },
          "areaServed": {
            "@type": "City",
            "name": "[Area Name]"
          },
          "description": "[15-20 word declarative description]"
        }
      ]
    },
    "SERVICE-LOCATION": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": "[LAT]",
            "longitude": "[LONG]"
          }
        },
        {
          "@type": "Service",
          "@id": "[page-url]#service",
          "name": "[Service Name]",
          "provider": {
            "@id": "[site-url]#organization"
          },
          "areaServed": {
            "@type": "City",
            "name": "[Area Name]"
          },
          "description": "[15-20 word declarative description]"
        }
      ]
    },
    "SERVICE-AREA": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          }
        },
        {
          "@type": "Service",
          "@id": "[page-url]#service",
          "name": "[Service Name]",
          "provider": {
            "@id": "[site-url]#organization"
          },
          "areaServed": {
            "@type": "AdministrativeArea",
            "name": "[Area Name]"
          },
          "description": "[15-20 word declarative description]"
        }
      ]
    },
    "SERVICE-AREA-COMBO": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          }
        },
        {
          "@type": "Service",
          "@id": "[page-url]#service",
          "name": "[Service Name]",
          "provider": {
            "@id": "[site-url]#organization"
          },
          "areaServed": [
            {
              "@type": "AdministrativeArea",
              "name": "[Area Name 1]"
            },
            {
              "@type": "AdministrativeArea",
              "name": "[Area Name 2]"
            }
          ],
          "description": "[15-20 word declarative description]"
        }
      ]
    },
    "CUSTOM": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": "[LAT]",
            "longitude": "[LONG]"
          }
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "mainEntity": {
            "@id": "[site-url]#organization"
          }
        }
      ]
    },
    "SECONDARY-ABOUT": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": "[LAT]",
            "longitude": "[LONG]"
          }
        },
        {
          "@type": "AboutPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "mainEntity": {
            "@id": "[site-url]#organization"
          }
        }
      ]
    },
    "SECONDARY-CONTACT": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": "[LAT]",
            "longitude": "[LONG]"
          }
        },
        {
          "@type": "ContactPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "mainEntity": {
            "@id": "[site-url]#organization"
          }
        }
      ]
    },
    "SECONDARY-OTHER": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": "[LAT]",
            "longitude": "[LONG]"
          }
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "mainEntity": {
            "@id": "[site-url]#organization"
          }
        }
      ]
    },
    "HOME-NO-GEO": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "description": "[Business description]",
          "url": "[site-url]",
          "telephone": "[Phone]",
          "email": "[Email]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]",
            "addressCountry": "US"
          },
          "openingHoursSpecification": [
            {
              "@type": "OpeningHoursSpecification",
              "dayOfWeek": [
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday"
              ],
              "opens": "[Opens]",
              "closes": "[Closes]"
            }
          ],
          "sameAs": [
            "[Facebook_URL]",
            "[Instagram_URL]"
          ],
          "priceRange": "[Price Range]",
          "logo": {
            "@type": "ImageObject",
            "url": "[Logo_URL]"
          }
        },
        {
          "@type": "WebPage",
          "@id": "[site-url]#webpage",
          "url": "[site-url]",
          "mainEntity": {
            "@id": "[site-url]#organization"
          }
        }
      ]
    },
    "SERVICE-NO-GEO": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          }
        },
        {
          "@type": "Service",
          "@id": "[page-url]#service",
          "name": "[Service Name]",
          "provider": {
            "@id": "[site-url]#organization"
          },
          "areaServed": {
            "@type": "City",
            "name": "[Area Name]"
          },
          "description": "[15-20 word declarative description]"
        }
      ]
    },
    "SECONDARY-CONTACT-NO-GEO": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          }
        },
        {
          "@type": "ContactPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "mainEntity": {
            "@id": "[site-url]#organization"
          }
        }
      ]
    },
    "SECONDARY-OTHER-NO-GEO": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          }
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "mainEntity": {
            "@id": "[site-url]#organization"
          }
        }
      ]
    }
  },
  "routes": {
    "/": {
      "template": "HOME-NO-GEO",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/"
      }
    },
    "/services/drain-cleaning/": {
      "template": "SERVICE-NO-GEO",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/services/drain-cleaning/",
        "service-name": "Drain Cleaning",
        "area-name": "Harrison",
        "15-20-word-declarative-description": "Scheduled drain cleaning from Spine Plumbing Co that clears blocked drains for Harrison homes and shops."
      }
    },
    "/contact/": {
      "template": "SECONDARY-CONTACT-NO-GEO",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/contact/"
      }
    },
    "/thank-you/": {
      "template": "SECONDARY-OTHER-NO-GEO",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/thank-you/"
      }
    }
  }
}
```

---

## Schema Sources

Every organization entity cites `business/info.md`. Every page entity cites the route's `body` section, the only section in each route's wireframe view.

<!-- schema-sources:v1 -->
```json
{
  "routes": {
    "/": {
      "[site-url]#organization": {
        "fact": "business/info.md"
      },
      "[site-url]#webpage": {
        "section": "body"
      }
    },
    "/services/drain-cleaning/": {
      "[site-url]#organization": {
        "fact": "business/info.md"
      },
      "[page-url]#service": {
        "section": "body"
      }
    },
    "/contact/": {
      "[site-url]#organization": {
        "fact": "business/info.md"
      },
      "[page-url]#webpage": {
        "section": "body"
      }
    },
    "/thank-you/": {
      "[site-url]#organization": {
        "fact": "business/info.md"
      },
      "[page-url]#webpage": {
        "section": "body"
      }
    }
  }
}
```

---

## LocalBusiness Subtypes

`Plumber` is the most specific Schema.org subtype for this business (HomeAndConstructionBusiness > Plumber). See the **Canonical LocalBusiness Subtypes Reference** in `libraries/schema-structured-data-guide.md`.

---

## Implementation Notes

1. **Self-contained pages:** Every page includes both the business entity and page-specific schema in a single `@graph`.
2. **Machine plan:** `templates.<NAME>.graph` is the authoritative entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The organization `@id` is always `[site-url]#organization`. Never change it per page.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`, ideally in the first 14KB.
5. **Entity ordering:** The organization comes first in each `@graph`, then the referencing entity.
6. **Compact vs Full:** Only the homepage carries the full organization (description, email, openingHoursSpecification, sameAs, priceRange, logo). No route carries `geo` because the SAB office has no coordinates.
7. **Opening hours:** The HOME template carries one Monday-Friday `OpeningHoursSpecification` (`[Opens]`/`[Closes]` = 08:00/18:00). The Saturday 09:00-14:00 hours in `business/info.md` have no slot in the documented template.
8. **BreadcrumbList:** Not in the plan graphs. The documented examples do not carry it inline and it has no `@id`.
9. **Validation:** After substituting all placeholders, JSON-encode values and validate with `JSON.parse()` or Google's Rich Results Test before deployment.

---

## Handoff Notes

- **Deliverable:** Schema recommendations for all template types, with machine plan and sources for 4 routes
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title/description values
- **Notes:** Route tokens stamp `site-url` as `https://spine.example.com/`. Producer-stamped route tokens win over build facts in `inject-schema-facts.ts` and `verify-schema-conformance.js`, so a build on another origin keeps these production URLs in its `@id` values.
