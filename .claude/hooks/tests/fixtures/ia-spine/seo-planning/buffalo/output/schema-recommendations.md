---
created: 2026-11-17
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: buffalo
business_type: PLB
business_schema_type: HomeAndConstructionBusiness
status: complete
---

# Schema Recommendations: buffalo

> Schema patterns defined in `subroutines/planning/schema-recommendation.md`. See that file for the authoritative templates.

## Overview

This document provides JSON-LD structured data recommendations for each template type. Every page includes the organization entity alongside page-specific schemas in a single `@graph` array, so all `@id` references resolve on the same page.

**Business Type:** PLB (page plan `offices[].office_type: plb` for buffalo-ny)
**Business Schema Type:** `HomeAndConstructionBusiness` (handoff input). Schema.org has no pest-control subtype, so this parent type is the most specific valid choice. Do not switch to a guessed subtype.
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/
**Routes bound:** 42 (1 HOME, 17 LOCATION, 12 SERVICE, 12 SERVICE-LOCATION)

---

## Self-Contained Schema Pattern

Google processes structured data page by page and cannot resolve cross-page `@id` references. Each page includes the organization entity alongside its page-specific schema. The organization `@id` is always `[site-url]#organization` (`[site-url]` = `[Home_URL]`, the homepage base URL). Only the property depth varies: full on HOME, compact elsewhere.

Token spelling: `[site-url]` is the homepage base URL and `[page-url]` is the current route on the canonical site URL (the builder's `[Current_URL]`/`[Page_URL]`). `[location-url]` is the Buffalo office page URL, stamped per route from `locations/buffalo-ny/info.md`.

---

## Schema by Template Type

### HOME Template (`/`)

**Schema Type:** HomeAndConstructionBusiness (full) + WebPage in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "[Business_Schema_Type]",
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
}
```

---

### LOCATION Template (`/locations/buffalo-ny` and its 16 geo-area pages)

**Schema Type:** HomeAndConstructionBusiness (branch) + inlined parentOrganization + WebPage in `@graph`

All 17 LOCATION routes are served by the single Buffalo office (PLB). The geo-area pages (Alden through Williamsville) have no office of their own, so every LOCATION route binds the branch entity to the Buffalo office: `[location-url]` is stamped as `https://buffaloexterminators.com/locations/buffalo-ny/` and `[Location]` as `Buffalo`. This keeps one branch `@id` across the 17 pages instead of inventing a branch per town. Each page keeps its own `[page-url]#webpage`.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "[Business_Schema_Type]",
      "@id": "[location-url]#location",
      "name": "[Business Name] - [Location]",
      "url": "[location-url]",
      "parentOrganization": {
        "@type": "[Business_Schema_Type]",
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
        "@id": "[location-url]#location"
      }
    }
  ]
}
```

---

### SERVICE Template (12 pest pages, e.g. `/bed-bugs`)

**Schema Type:** HomeAndConstructionBusiness (compact) + Service in `@graph`. `areaServed` is City `Buffalo`.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "[Business_Schema_Type]",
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
      "description": "[Service description]"
    }
  ]
}
```

---

### SERVICE-LOCATION Template (12 pages, e.g. `/bed-bugs/buffalo-ny`)

**Schema Type:** HomeAndConstructionBusiness (compact) + Service in `@graph`. `areaServed` is City `Buffalo`. `[Service Name]` is stamped as "<service> in Buffalo, NY" so it differs from the SERVICE page.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "[Business_Schema_Type]",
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
      "description": "[Service description]"
    }
  ]
}
```

---

### SERVICE-AREA Template (SAB only, no route in this plan)

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "[Business_Schema_Type]",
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
        "@type": "AdministrativeArea",
        "name": "[Area Name]"
      },
      "description": "[Service description]"
    }
  ]
}
```

### SERVICE-AREA-COMBO Template (SAB only, no route in this plan)

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "[Business_Schema_Type]",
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
      "areaServed": [
        {
          "@type": "AdministrativeArea",
          "name": "[County 1]"
        },
        {
          "@type": "AdministrativeArea",
          "name": "[County 2]"
        }
      ],
      "description": "[Service description]"
    }
  ]
}
```

### CUSTOM Template (no route in this plan)

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "[Business_Schema_Type]",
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
}
```

### SECONDARY Templates (no route in this plan)

**About Page:**

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "[Business_Schema_Type]",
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
}
```

**Contact Page:**

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "[Business_Schema_Type]",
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
}
```

---

### BreadcrumbList

Add a BreadcrumbList to the same `@graph` on every non-home page. It references no `@id`, so it is not part of the machine plan graphs.

```json
{
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
    { "@type": "ListItem", "position": 2, "name": "[Page Name]", "item": "[page-url]" }
  ]
}
```

Geo-area and SERVICE-LOCATION pages have the page-plan parent `/locations/buffalo-ny`, so insert it as position 2 and move the page to position 3.

---

## Token Values

Stamped per route in the machine plan (producer-known):

| Token | Value | Source |
|-------|-------|--------|
| `business-schema-type` | HomeAndConstructionBusiness | handoff `business_schema_type` |
| `location-url` | https://buffaloexterminators.com/locations/buffalo-ny/ | `locations/buffalo-ny/info.md` |
| `location` | Buffalo | `locations/buffalo-ny/info.md` |
| `service-name` | service record name, plus " in Buffalo, NY" on SERVICE-LOCATION | `services/<slug>.md` |
| `area-name` | Buffalo | page-plan parent office buffalo-ny |
| `service-description` | 18-19 word declarative line per service | service record + `facts/trust.yaml` |

Resolved by the builder from business data:

| Token | Record value | Status |
|-------|--------------|--------|
| `site-url`, `page-url` | `site` in astro.config.mjs | builder |
| `phone` | 716-800-2847 | `locations/buffalo-ny/info.md` |
| `street`, `city`, `state`, `zip` | 567 Exchange St, Suite 303 / Buffalo / NY / 14210 | `locations/buffalo-ny/info.md` |
| `business-name` | none | **No record.** Meta mapping uses "Buffalo Exterminators" from the domain. Add a record. |
| `lat`, `long`, `opens`, `closes`, `email`, `facebook-url`, `instagram-url`, `price-range`, `logo-url`, `business-description` | none | No record. Omit the optional property per `schema-graph-rendering.md`. Never emit a residual token. |

---

## Machine Plan

This artifact carries exactly one marked machine plan block, placed after the prose and before the sources block. It is the only machine-read region of this document.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "schema-recommendation@1.0.3",
  "tokens": [
    "site-url",
    "page-url",
    "location-url",
    "business-schema-type",
    "business-name",
    "business-description",
    "phone",
    "email",
    "street",
    "city",
    "state",
    "zip",
    "lat",
    "long",
    "opens",
    "closes",
    "facebook-url",
    "instagram-url",
    "price-range",
    "logo-url",
    "location",
    "service-name",
    "service-description",
    "area-name",
    "county-1",
    "county-2"
  ],
  "templates": {
    "HOME": {
      "graph": [
        {
          "@type": "[Business_Schema_Type]",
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
          "@type": "[Business_Schema_Type]",
          "@id": "[location-url]#location",
          "name": "[Business Name] - [Location]",
          "url": "[location-url]",
          "parentOrganization": {
            "@type": "[Business_Schema_Type]",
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
            "@id": "[location-url]#location"
          }
        }
      ]
    },
    "SERVICE": {
      "graph": [
        {
          "@type": "[Business_Schema_Type]",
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
          "description": "[Service description]"
        }
      ]
    },
    "SERVICE-LOCATION": {
      "graph": [
        {
          "@type": "[Business_Schema_Type]",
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
          "description": "[Service description]"
        }
      ]
    },
    "SERVICE-AREA": {
      "graph": [
        {
          "@type": "[Business_Schema_Type]",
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
            "@type": "AdministrativeArea",
            "name": "[Area Name]"
          },
          "description": "[Service description]"
        }
      ]
    },
    "SERVICE-AREA-COMBO": {
      "graph": [
        {
          "@type": "[Business_Schema_Type]",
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
          "areaServed": [
            {
              "@type": "AdministrativeArea",
              "name": "[County 1]"
            },
            {
              "@type": "AdministrativeArea",
              "name": "[County 2]"
            }
          ],
          "description": "[Service description]"
        }
      ]
    },
    "CUSTOM": {
      "graph": [
        {
          "@type": "[Business_Schema_Type]",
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
          "@type": "[Business_Schema_Type]",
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
          "@type": "[Business_Schema_Type]",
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
    }
  },
  "routes": {
    "/": {
      "template": "HOME",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness"
      }
    },
    "/locations/buffalo-ny": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/alden": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/amherst": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/cheektowaga": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/clarence": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/depew": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/east-aurora": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/eden": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/hamburg": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/kaisertown": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/kenmore": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/lackawanna": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/lancaster": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/north-buffalo": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/orchard-park": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/west-seneca": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/williamsville": {
      "template": "LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/bed-bugs": {
      "template": "SERVICE",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Bed Bug Exterminator",
        "area-name": "Buffalo",
        "service-description": "Licensed bed bug treatment for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/bed-bugs/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Bed Bug Exterminator in Buffalo, NY",
        "area-name": "Buffalo",
        "service-description": "Licensed bed bug treatment for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/rodents": {
      "template": "SERVICE",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Rodent Control",
        "area-name": "Buffalo",
        "service-description": "Licensed rodent control for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/rodents/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Rodent Control in Buffalo, NY",
        "area-name": "Buffalo",
        "service-description": "Licensed rodent control for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/ants": {
      "template": "SERVICE",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Ant Control",
        "area-name": "Buffalo",
        "service-description": "Licensed ant control for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/ants/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Ant Control in Buffalo, NY",
        "area-name": "Buffalo",
        "service-description": "Licensed ant control for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/bees": {
      "template": "SERVICE",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Bee Removal",
        "area-name": "Buffalo",
        "service-description": "Licensed bee removal for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/bees/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Bee Removal in Buffalo, NY",
        "area-name": "Buffalo",
        "service-description": "Licensed bee removal for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/cockroaches": {
      "template": "SERVICE",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Cockroach Exterminator",
        "area-name": "Buffalo",
        "service-description": "Licensed cockroach treatment for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/cockroaches/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Cockroach Exterminator in Buffalo, NY",
        "area-name": "Buffalo",
        "service-description": "Licensed cockroach treatment for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/wasps": {
      "template": "SERVICE",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Wasp Removal",
        "area-name": "Buffalo",
        "service-description": "Licensed wasp removal for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/wasps/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Wasp Removal in Buffalo, NY",
        "area-name": "Buffalo",
        "service-description": "Licensed wasp removal for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/mice": {
      "template": "SERVICE",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Mouse Control",
        "area-name": "Buffalo",
        "service-description": "Licensed mouse control for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/mice/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Mouse Control in Buffalo, NY",
        "area-name": "Buffalo",
        "service-description": "Licensed mouse control for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/mosquitoes": {
      "template": "SERVICE",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Mosquito Exterminator",
        "area-name": "Buffalo",
        "service-description": "Licensed mosquito control for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/mosquitoes/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Mosquito Exterminator in Buffalo, NY",
        "area-name": "Buffalo",
        "service-description": "Licensed mosquito control for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/rats": {
      "template": "SERVICE",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Rat Exterminator",
        "area-name": "Buffalo",
        "service-description": "Licensed rat control for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/rats/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Rat Exterminator in Buffalo, NY",
        "area-name": "Buffalo",
        "service-description": "Licensed rat control for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/fleas": {
      "template": "SERVICE",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Flea Exterminator",
        "area-name": "Buffalo",
        "service-description": "Licensed flea treatment for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/fleas/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Flea Exterminator in Buffalo, NY",
        "area-name": "Buffalo",
        "service-description": "Licensed flea treatment for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/flies": {
      "template": "SERVICE",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Fly Exterminator",
        "area-name": "Buffalo",
        "service-description": "Licensed fly control for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/flies/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Fly Exterminator in Buffalo, NY",
        "area-name": "Buffalo",
        "service-description": "Licensed fly control for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/ticks": {
      "template": "SERVICE",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Tick Exterminator",
        "area-name": "Buffalo",
        "service-description": "Licensed tick control for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
      }
    },
    "/ticks/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "business-schema-type": "HomeAndConstructionBusiness",
        "service-name": "Tick Exterminator in Buffalo, NY",
        "area-name": "Buffalo",
        "service-description": "Licensed tick control for Buffalo, New York homes and businesses, starting with an onsite inspection and custom plan."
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
        "fact": "locations/buffalo-ny/info.md"
      },
      "[site-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/alden": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/amherst": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/cheektowaga": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/clarence": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/depew": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/east-aurora": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/eden": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/hamburg": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/kaisertown": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/kenmore": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/lackawanna": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/lancaster": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/north-buffalo": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/orchard-park": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/west-seneca": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/williamsville": {
      "[location-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/bed-bugs": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/bed-bugs.md"
      }
    },
    "/bed-bugs/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/bed-bugs.md"
      }
    },
    "/rodents": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/rodents.md"
      }
    },
    "/rodents/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/rodents.md"
      }
    },
    "/ants": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/ants.md"
      }
    },
    "/ants/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/ants.md"
      }
    },
    "/bees": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/bees.md"
      }
    },
    "/bees/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/bees.md"
      }
    },
    "/cockroaches": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/cockroaches.md"
      }
    },
    "/cockroaches/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/cockroaches.md"
      }
    },
    "/wasps": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/wasps.md"
      }
    },
    "/wasps/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/wasps.md"
      }
    },
    "/mice": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/mice.md"
      }
    },
    "/mice/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/mice.md"
      }
    },
    "/mosquitoes": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/mosquitoes.md"
      }
    },
    "/mosquitoes/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/mosquitoes.md"
      }
    },
    "/rats": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/rats.md"
      }
    },
    "/rats/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/rats.md"
      }
    },
    "/fleas": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/fleas.md"
      }
    },
    "/fleas/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/fleas.md"
      }
    },
    "/flies": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/flies.md"
      }
    },
    "/flies/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/flies.md"
      }
    },
    "/ticks": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/ticks.md"
      }
    },
    "/ticks/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/ticks.md"
      }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** Every page includes the business entity and the page-specific schema in one `@graph`.
2. **Consistent @id:** The organization `@id` is always `[site-url]#organization`. The branch `@id` is always `[location-url]#location`.
3. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`, ideally in the first 14KB.
4. **Entity ordering:** Referenced entity first, then the referencing entity.
5. **No FAQPage:** Pages carry an FAQ section, but no FAQPage schema is planned.
6. **Validation:** After substitution, JSON-encode values and validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 42 routes across 4 used template types (9 declared)
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Notes:** Business name, geo coordinates, opening hours, email, social profiles, price range and logo have no business record. The organization `name` is a required LocalBusiness property, so add a business-name record before build. Termite control is not offered (page-plan lock dropped as not_offered) and appears in no Service entity.
