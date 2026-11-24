---
created: 2026-11-24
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

| Route | Template Type | Bound Template | Page Schema |
|-------|---------------|----------------|-------------|
| / | HOME | HOME-NO-GEO | Plumber (full) + WebPage |
| /services/drain-cleaning/ | SERVICE | SERVICE-NO-GEO | Plumber (compact) + Service |
| /contact/ | SECONDARY (contact) | SECONDARY-CONTACT-NO-GEO | Plumber (compact) + ContactPage |
| /thank-you/ | SECONDARY (confirmation) | SECONDARY-NO-GEO | Plumber (compact) + WebPage |

Every route binds a `-NO-GEO` variant because the `harrison` office row in `facts/office-coordinates.yaml` has `coordinates: null`.

---

## Self-Contained Schema Pattern

Google processes structured data page-by-page; cross-page `@id` references are dangling pointers that Google cannot resolve. Each page must include the organization entity alongside page-specific schemas. This is not duplicate spam — each inclusion serves a semantic purpose (`provider`, `mainEntity`). The `@id` remains consistent across pages (`[site-url]#organization`) for entity identity; only the property depth varies (full on HOME, compact elsewhere).

`[site-url]` is `https://spine.example.com/` (with trailing slash), so the organization `@id` resolves to `https://spine.example.com/#organization`. Page-specific ids use `[page-url]`, the route's full absolute URL.

---

## Schema by Template Type

### HOME Template (`/`)

**Schema Type:** Plumber (full) + WebPage in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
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
          "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          "opens": "[Opens]",
          "closes": "[Closes]"
        }
      ],
      "sameAs": ["[Facebook_URL]", "[Instagram_URL]"],
      "priceRange": "[Price Range]",
      "logo": { "@type": "ImageObject", "url": "[Logo_URL]" }
    },
    {
      "@type": "WebPage",
      "@id": "[site-url]#webpage",
      "url": "[site-url]",
      "mainEntity": { "@id": "[site-url]#organization" }
    }
  ]
}
```

---

### SERVICE Template (`/services/drain-cleaning/`)

**Schema Type:** Plumber (compact) + Service in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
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
      "provider": { "@id": "[site-url]#organization" },
      "areaServed": { "@type": "City", "name": "[Area Name]" },
      "description": "[15-20 word declarative description]"
    }
  ]
}
```

---

### SECONDARY Templates (`/contact/`, `/thank-you/`)

**Contact Page:** Plumber (compact) + ContactPage in `@graph`. **Thank-you Page:** the same graph with `"@type": "WebPage"` in place of `ContactPage`.

```json
{
  "@context": "https://schema.org",
  "@graph": [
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
      "mainEntity": { "@id": "[site-url]#organization" }
    }
  ]
}
```

The machine plan below also carries the unbound LOCATION, SERVICE-LOCATION, SERVICE-AREA, SERVICE-AREA-COMBO, CUSTOM and SECONDARY-ABOUT templates for completeness.

---

## Machine Plan

This artifact carries exactly one marked machine plan block, placed after the prose and before the sources block. The block between the marker and its closing fence is the only machine-read region of this document; prose and the fenced examples above are human documentation only.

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
    "SECONDARY": {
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
    "SECONDARY-NO-GEO": {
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
        "15-20-word-declarative-description": "Spine Plumbing Co clears slow and blocked drains for homes and shops in Harrison, Ohio, on a scheduled visit."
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
      "template": "SECONDARY-NO-GEO",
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

After the machine plan, one marked sources block ties every top-level graph entity of each planned route's template to a section of that route or a business record.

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

`Plumber` is the most specific Schema.org subtype for this business (HomeAndConstructionBusiness → Plumber). See the **Canonical LocalBusiness Subtypes Reference** in `libraries/schema-structured-data-guide.md`.

Full list: https://schema.org/LocalBusiness

---

## Implementation Notes

1. **Self-contained pages:** Every page includes both the business entity and page-specific schema in a single `@graph`. Google processes pages independently and cannot resolve cross-page `@id` references.
2. **Machine plan:** The `## Machine Plan` block is the only machine-read region. Its `templates.<NAME>.graph` is the entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The organization `@id` is always `[site-url]#organization` (`https://spine.example.com/#organization`) on every page.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`, ideally in the first 14KB.
5. **Entity ordering:** The organization comes first in each `@graph`, then the referencing entity.
6. **Compact vs Full:** Only the homepage carries the full organization. Other pages use the compact version. No route carries `geo` because the `harrison` office has null coordinates.
7. **Validation:** After substituting all placeholders, JSON-encode values and validate with `JSON.parse()` or Google's Rich Results Test before deployment.

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 4 routes (HOME, SERVICE, SECONDARY contact, SECONDARY confirmation)
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title/description values
- **Notes:** Every route's `tokens` sets resolved `site-url` and `page-url`. `/services/drain-cleaning/` also sets `service-name`, `area-name` and the Service description. Business-wide tokens (name, phone, address, hours, social, logo) resolve from `business/info.md` downstream. The HOME graph carries one Monday-Friday hours row. The Saturday 09:00-14:00 hours in `business/info.md` have no row in the template. `/thank-you/` binds a `SECONDARY` template (compact organization + WebPage) because the documented SECONDARY keys cover only About and Contact. BreadcrumbList is left out of the graphs because the base examples do not carry it and it has no `@id`.
