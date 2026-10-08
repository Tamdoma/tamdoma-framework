---
created: 2026-10-08
skill: test-audit-technical-seo
mode: planning
version: 2.2.0
project: spine-local
business_type: SAB
business_schema_type: Plumber
status: complete
---

# Schema Recommendations: spine-local

> Schema patterns defined in `subroutines/planning/schema-recommendation.md`. See that file for the authoritative templates.

## Overview

This document provides JSON-LD structured data recommendations for each template type. Every page includes the organization entity alongside page-specific schemas in a single `@graph` array, ensuring all `@id` references resolve on the same page.

**Business Type:** SAB
**Business Schema Type:** Plumber
**Site URL:** https://spine.example.com/
**IA Source:** /.spec/workspaces/schema-spine/deliverables/architecture/spine-local-ia/ia.md

---

## Self-Contained Schema Pattern

Google processes structured data page-by-page. Cross-page `@id` references are dangling pointers that Google cannot resolve, so each page includes the organization entity alongside its page-specific schema. The `@id` stays `[site-url]#organization` on every page (`https://spine.example.com/#organization`). Only the property depth varies: full on HOME, compact elsewhere.

URL tokens use two spellings only. `[site-url]` is the homepage base URL (the subroutine's `[Home_URL]`). `[page-url]` is the current page URL (the subroutine's `[Current_URL]`, `[Service_URL]`, and `[Location_URL]`).

---

## Route Inventory

| Route | IA Template | Schema Template | Entities |
|-------|-------------|-----------------|----------|
| / | HOME | HOME | Plumber (full) + WebPage |
| /services/drain-cleaning/ | SERVICE | SERVICE | Plumber (compact) + Service (areaServed City: Harrison) |
| /contact/ | CONTACT | SECONDARY-CONTACT | Plumber (compact) + ContactPage |
| /thank-you/ | SECONDARY | CUSTOM | Plumber (compact) + WebPage (page is noindex) |

---

## Schema by Template Type

### HOME Template (used by `/`)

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
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": "[LAT]",
        "longitude": "[LONG]"
      },
      "openingHoursSpecification": [
        {
          "@type": "OpeningHoursSpecification",
          "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          "opens": "[HH:MM]",
          "closes": "[HH:MM]"
        }
      ],
      "sameAs": ["[Facebook_URL]", "[Instagram_URL]"],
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
      "mainEntity": { "@id": "[site-url]#organization" }
    }
  ]
}
```

---

### SERVICE Template (used by `/services/drain-cleaning/`)

**Schema Type:** Plumber (compact) + Service in `@graph`. The `provider` reference resolves on-page.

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
      "provider": { "@id": "[site-url]#organization" },
      "areaServed": { "@type": "City", "name": "[Area Name]" },
      "description": "[15-20 word declarative description]"
    }
  ]
}
```

**`areaServed` variations:** SERVICE and SERVICE-LOCATION use `City`. SERVICE-AREA uses `AdministrativeArea`. SERVICE-AREA-COMBO uses an array of `AdministrativeArea`.

---

### SECONDARY-CONTACT Template (used by `/contact/`)

**Schema Type:** Plumber (compact) + ContactPage in `@graph`. The `mainEntity` reference resolves on-page.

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
      "mainEntity": { "@id": "[site-url]#organization" }
    }
  ]
}
```

---

### CUSTOM Template (used by `/thank-you/`)

**Schema Type:** Plumber (compact) + WebPage in `@graph`. The IA marks `/thank-you/` as a SECONDARY noindex confirmation page. It is neither About nor Contact, so it binds the generic WebPage pattern. The page still carries the self-contained graph so no `@id` dangles.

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
      "mainEntity": { "@id": "[site-url]#organization" }
    }
  ]
}
```

---

### Unused Templates

LOCATION, SERVICE-LOCATION, SERVICE-AREA, SERVICE-AREA-COMBO, and SECONDARY-ABOUT have no route in this IA. LOCATION and SERVICE-LOCATION are PLB-only. They are declared in the machine plan for completeness, following the subroutine templates.

---

## Implementation Notes

1. **Self-contained pages:** Every page includes both the business entity and page-specific schema in a single `@graph`.
2. **Machine plan:** The `## Machine Plan` block is the only machine-read region. Its `templates.<NAME>.graph` is the entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The organization `@id` is `https://spine.example.com/#organization` on every page.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`, ideally in the first 14KB.
5. **Entity ordering:** The organization comes first in each `@graph`, then the referencing entity.
6. **Compact vs Full:** Only the homepage carries the full organization (hours, sameAs, priceRange, logo, email, description).
7. **BreadcrumbList:** Add as an extra `@graph` item if breadcrumbs are built. It is not part of the plan graphs because it has no `@id`.
8. **Validation:** After substituting all placeholders, JSON-encode values, escape any `</script>` as `<\/script>`, and validate with `JSON.parse()` or Google's Rich Results Test.

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 4 routes across 4 bound templates
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title/description values
- **Notes:** The IA supplies no phone, email, street address, coordinates, hours, logo, or social profiles. Those tokens stay unresolved in the plan and must come from a facts file before build. `/thank-you/` is noindex but still planned and checked.

---

## Machine Plan

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "schema-recommendation@1.0.2",
  "tokens": [
    "site-url",
    "page-url",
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
    "hh:mm",
    "facebook-url",
    "instagram-url",
    "price-range",
    "logo-url",
    "location",
    "service-name",
    "area-name",
    "15-20-word-declarative-description",
    "county-1",
    "county-2"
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
          "address": {"@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]", "addressCountry": "US"},
          "geo": {"@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]"},
          "openingHoursSpecification": [
            {"@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "opens": "[HH:MM]", "closes": "[HH:MM]"}
          ],
          "sameAs": ["[Facebook_URL]", "[Instagram_URL]"],
          "priceRange": "[Price Range]",
          "logo": {"@type": "ImageObject", "url": "[Logo_URL]"}
        },
        {
          "@type": "WebPage",
          "@id": "[site-url]#webpage",
          "url": "[site-url]",
          "mainEntity": {"@id": "[site-url]#organization"}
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
          "parentOrganization": {"@type": "Plumber", "@id": "[site-url]#organization", "name": "[Business Name]", "url": "[site-url]", "telephone": "[Phone]"},
          "address": {"@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]"},
          "geo": {"@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]"}
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "mainEntity": {"@id": "[page-url]#location"}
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
          "address": {"@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]"},
          "geo": {"@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]"}
        },
        {
          "@type": "Service",
          "@id": "[page-url]#service",
          "name": "[Service Name]",
          "provider": {"@id": "[site-url]#organization"},
          "areaServed": {"@type": "City", "name": "[Area Name]"},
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
          "address": {"@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]"},
          "geo": {"@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]"}
        },
        {
          "@type": "Service",
          "@id": "[page-url]#service",
          "name": "[Service Name]",
          "provider": {"@id": "[site-url]#organization"},
          "areaServed": {"@type": "City", "name": "[Area Name]"},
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
          "address": {"@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]"},
          "geo": {"@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]"}
        },
        {
          "@type": "Service",
          "@id": "[page-url]#service",
          "name": "[Service Name]",
          "provider": {"@id": "[site-url]#organization"},
          "areaServed": {"@type": "AdministrativeArea", "name": "[Area Name]"},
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
          "address": {"@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]"},
          "geo": {"@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]"}
        },
        {
          "@type": "Service",
          "@id": "[page-url]#service",
          "name": "[Service Name]",
          "provider": {"@id": "[site-url]#organization"},
          "areaServed": [
            {"@type": "AdministrativeArea", "name": "[County 1]"},
            {"@type": "AdministrativeArea", "name": "[County 2]"}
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
          "address": {"@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]"},
          "geo": {"@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]"}
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "mainEntity": {"@id": "[site-url]#organization"}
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
          "address": {"@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]"},
          "geo": {"@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]"}
        },
        {
          "@type": "AboutPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "mainEntity": {"@id": "[site-url]#organization"}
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
          "address": {"@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]"},
          "geo": {"@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]"}
        },
        {
          "@type": "ContactPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "mainEntity": {"@id": "[site-url]#organization"}
        }
      ]
    }
  },
  "routes": {
    "/": {
      "template": "HOME",
      "tokens": {"site-url": "https://spine.example.com/", "page-url": "https://spine.example.com/", "business-name": "Spine Plumbing Co"}
    },
    "/services/drain-cleaning/": {
      "template": "SERVICE",
      "tokens": {"site-url": "https://spine.example.com/", "page-url": "https://spine.example.com/services/drain-cleaning/", "business-name": "Spine Plumbing Co", "service-name": "Drain Cleaning", "area-name": "Harrison"}
    },
    "/contact/": {
      "template": "SECONDARY-CONTACT",
      "tokens": {"site-url": "https://spine.example.com/", "page-url": "https://spine.example.com/contact/", "business-name": "Spine Plumbing Co"}
    },
    "/thank-you/": {
      "template": "CUSTOM",
      "tokens": {"site-url": "https://spine.example.com/", "page-url": "https://spine.example.com/thank-you/", "business-name": "Spine Plumbing Co"}
    }
  }
}
```
