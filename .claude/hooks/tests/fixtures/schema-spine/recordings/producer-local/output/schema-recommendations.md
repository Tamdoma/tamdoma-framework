---
created: 2026-11-17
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

### Route Bindings

| Route | View template_type | Stem | Schema template | Graph |
|-------|--------------------|------|-----------------|-------|
| / | HOME | home | HOME | Plumber (full) + WebPage |
| /services/drain-cleaning/ | SERVICE | service | SERVICE | Plumber (compact) + Service |
| /contact/ | SECONDARY | secondary-contact | SECONDARY-CONTACT | Plumber (compact) + ContactPage |
| /thank-you/ | SECONDARY | secondary | CUSTOM | Plumber (compact) + WebPage |

---

## Self-Contained Schema Pattern

Google processes structured data page-by-page; cross-page `@id` references are dangling pointers that Google cannot resolve. Each page must include the organization entity alongside page-specific schemas. This is not duplicate spam — each inclusion serves a semantic purpose (`provider`, `mainEntity`, `parentOrganization`). The `@id` remains consistent across pages (`[site-url]#organization`) for entity identity; only the property depth varies (full on HOME, compact elsewhere).

Token use: `[site-url]` is the homepage base URL with trailing slash (`https://spine.example.com/`). `[page-url]` is the current page's full URL. Every `@id` uses only these two tokens, and both are stamped per route in the machine plan.

---

## Schema by Template Type

### HOME Template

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
      "mainEntity": { "@id": "[site-url]#organization" }
    }
  ]
}
```

---

### LOCATION Template (PLB only, no route bound)

**Schema Type:** Plumber (branch) + inlined parentOrganization + WebPage in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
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
      "mainEntity": { "@id": "[page-url]#location" }
    }
  ]
}
```

---

### SERVICE Template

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

**SERVICE-LOCATION** (PLB only, no route bound) uses the same graph with `areaServed` `@type: City`.

**SERVICE-AREA** (SAB, no route bound) uses the same graph with `areaServed` `@type: AdministrativeArea`.

**SERVICE-AREA-COMBO** (SAB, no route bound) differs only in `areaServed`, which is an array:

```json
"areaServed": [
  { "@type": "AdministrativeArea", "name": "[Area Name 1]" },
  { "@type": "AdministrativeArea", "name": "[Area Name 2]" }
]
```

---

### CUSTOM Template

**Schema Type:** Plumber (compact) + WebPage in `@graph`. Bound to `/thank-you/`, a SECONDARY form-confirmation page that is neither About nor Contact.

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

### SECONDARY Templates

**About Page (SECONDARY-ABOUT, no route bound):** same graph as CUSTOM with the page entity `@type: AboutPage`.

**Contact Page (SECONDARY-CONTACT):** Plumber (compact) + ContactPage in `@graph`. Bound to `/contact/`.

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

## Machine Plan

This artifact carries exactly one marked machine plan block, placed after the prose and before the sources block. The block between the marker and its closing fence is the only machine-read region of this document; prose and the fenced examples above are human documentation only.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "schema-recommendation@1.0.3",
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
    "opens",
    "closes",
    "facebook-url",
    "instagram-url",
    "price-range",
    "logo-url",
    "location",
    "service-name",
    "area-name",
    "area-name-1",
    "area-name-2",
    "15-20-word-declarative-description"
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
          "address": { "@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]", "addressCountry": "US" },
          "geo": { "@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]" },
          "openingHoursSpecification": [
            { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "opens": "[Opens]", "closes": "[Closes]" }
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
    },
    "LOCATION": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[page-url]#location",
          "name": "[Business Name] - [Location]",
          "url": "[page-url]",
          "parentOrganization": { "@type": "Plumber", "@id": "[site-url]#organization", "name": "[Business Name]", "url": "[site-url]", "telephone": "[Phone]" },
          "address": { "@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]" },
          "geo": { "@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]" }
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "mainEntity": { "@id": "[page-url]#location" }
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
          "address": { "@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]" },
          "geo": { "@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]" }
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
    },
    "SERVICE-LOCATION": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
          "telephone": "[Phone]",
          "address": { "@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]" },
          "geo": { "@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]" }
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
    },
    "SERVICE-AREA": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
          "telephone": "[Phone]",
          "address": { "@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]" },
          "geo": { "@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]" }
        },
        {
          "@type": "Service",
          "@id": "[page-url]#service",
          "name": "[Service Name]",
          "provider": { "@id": "[site-url]#organization" },
          "areaServed": { "@type": "AdministrativeArea", "name": "[Area Name]" },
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
          "address": { "@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]" },
          "geo": { "@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]" }
        },
        {
          "@type": "Service",
          "@id": "[page-url]#service",
          "name": "[Service Name]",
          "provider": { "@id": "[site-url]#organization" },
          "areaServed": [
            { "@type": "AdministrativeArea", "name": "[Area Name 1]" },
            { "@type": "AdministrativeArea", "name": "[Area Name 2]" }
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
          "address": { "@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]" },
          "geo": { "@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]" }
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "mainEntity": { "@id": "[site-url]#organization" }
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
          "address": { "@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]" },
          "geo": { "@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]" }
        },
        {
          "@type": "AboutPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "mainEntity": { "@id": "[site-url]#organization" }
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
          "address": { "@type": "PostalAddress", "streetAddress": "[Street]", "addressLocality": "[City]", "addressRegion": "[State]", "postalCode": "[ZIP]" },
          "geo": { "@type": "GeoCoordinates", "latitude": "[LAT]", "longitude": "[LONG]" }
        },
        {
          "@type": "ContactPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "mainEntity": { "@id": "[site-url]#organization" }
        }
      ]
    }
  },
  "routes": {
    "/": {
      "template": "HOME",
      "tokens": { "site-url": "https://spine.example.com/", "page-url": "https://spine.example.com/" }
    },
    "/services/drain-cleaning/": {
      "template": "SERVICE",
      "tokens": { "site-url": "https://spine.example.com/", "page-url": "https://spine.example.com/services/drain-cleaning/", "service-name": "Drain Cleaning", "area-name": "Harrison" }
    },
    "/contact/": {
      "template": "SECONDARY-CONTACT",
      "tokens": { "site-url": "https://spine.example.com/", "page-url": "https://spine.example.com/contact/" }
    },
    "/thank-you/": {
      "template": "CUSTOM",
      "tokens": { "site-url": "https://spine.example.com/", "page-url": "https://spine.example.com/thank-you/" }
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
      "[site-url]#organization": { "fact": "business/info.md" },
      "[site-url]#webpage": { "section": "body" }
    },
    "/services/drain-cleaning/": {
      "[site-url]#organization": { "fact": "business/info.md" },
      "[page-url]#service": { "section": "body" }
    },
    "/contact/": {
      "[site-url]#organization": { "fact": "business/info.md" },
      "[page-url]#webpage": { "section": "body" }
    },
    "/thank-you/": {
      "[site-url]#organization": { "fact": "business/info.md" },
      "[page-url]#webpage": { "section": "body" }
    }
  }
}
```

---

## LocalBusiness Subtypes

`Plumber` is the most specific Schema.org subtype for this business (HomeAndConstructionBusiness category). See the **Canonical LocalBusiness Subtypes Reference** in `libraries/schema-structured-data-guide.md` for the full categorized list.

Full list: https://schema.org/LocalBusiness

---

## Implementation Notes

1. **Self-contained pages:** Every page includes both the business entity and page-specific schema in a single `@graph`. Google processes pages independently and cannot resolve cross-page `@id` references.
2. **Machine plan:** The `## Machine Plan` block is the only machine-read region; its `templates.<NAME>.graph` is the authoritative entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The organization `@id` is always `[site-url]#organization` on every page, which resolves to `https://spine.example.com/#organization`. Never change the `@id` per page.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`, ideally in the first 14KB.
5. **Entity ordering:** The organization is defined first in the `@graph` array, then the referencing entity (Service, WebPage, ContactPage).
6. **Compact vs Full:** Only the homepage carries the full organization schema (description, email, openingHoursSpecification, sameAs, priceRange, logo). Other pages use the compact version (name, url, telephone, address, geo).
7. **BreadcrumbList:** Not in the plan. The base templates do not carry it in their graphs, and the plan reader requires an `@id` on every graph entity.
8. **Validation:** After substituting all placeholders, JSON-encode values and validate with `JSON.parse()` or Google's Rich Results Test before deployment.

---

## Handoff Notes

- **Deliverable:** Schema recommendations for all nine template types, with four routes bound
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Notes:** Business-wide tokens (`[Business Name]`, `[Phone]`, `[Street]`, `[LAT]`, `[Opens]`, and the rest) resolve from `business/info.md` through the schema facts file. The business hours include Saturday 09:00-14:00, but the base HOME template carries only one Monday-Friday `OpeningHoursSpecification`, so Saturday hours are not in the plan. `/thank-you/` is a form-confirmation page and should ship `noindex`; it still carries schema because every page-plan route binds a template.
