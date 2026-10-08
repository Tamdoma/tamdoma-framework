---
created: 2026-10-08
skill: test-audit-technical-seo
mode: planning
version: 2.1.0
project: spine-local
business_type: SAB
business_schema_type: Plumber
status: complete
---

# Schema Recommendations: spine-local

> Schema patterns defined in `subroutines/planning/schema-recommendation.md` (v1.0.1). See that file for the authoritative templates.

## Overview

This document provides JSON-LD structured data recommendations for each template type. Every page includes the organization entity alongside page-specific schemas in a single `@graph` array, ensuring all `@id` references resolve on the same page.

**Business:** Spine Plumbing Co
**Business Type:** SAB (service area business, LOCAL scope)
**Schema.org Type:** `Plumber` (LocalBusiness > HomeAndConstructionBusiness > Plumber)
**Site URL:** https://spine.example.com
**IA Source:** /.spec/workspaces/schema-spine/deliverables/architecture/spine-local-ia/ia.md

### Route Bindings

| Route | IA Template | Schema Template | Notes |
|-------|-------------|-----------------|-------|
| / | HOME | HOME | Full organization entity |
| /services/drain-cleaning/ | SERVICE | SERVICE | areaServed: City "Harrison" |
| /contact/ | CONTACT | SECONDARY-CONTACT | ContactPage |
| /thank-you/ | SECONDARY | CUSTOM | Generic WebPage. Page is noindex. |

`/thank-you/` is neither an About nor a Contact page, so it binds the generic `CUSTOM` graph (compact organization + `WebPage`). The LOCATION, SERVICE-LOCATION, SERVICE-AREA, SERVICE-AREA-COMBO, and SECONDARY-ABOUT templates are documented below and declared in the machine plan, but no current IA route binds them.

---

## Self-Contained Schema Pattern

Google processes structured data page-by-page. Cross-page `@id` references are dangling pointers that Google cannot resolve. Each page includes the organization entity alongside page-specific schemas. Each inclusion serves a semantic purpose (`provider`, `mainEntity`, `parentOrganization`). The `@id` stays `[site-url]#organization` on every page for entity identity. Only the property depth varies (full on HOME, compact elsewhere).

### Tokens

`[site-url]` is the homepage base URL with no trailing slash (`https://spine.example.com`), so the organization `@id` resolves to `https://spine.example.com#organization` on every page. `[page-url]` is the absolute URL of the current page with its trailing slash (e.g. `https://spine.example.com/services/drain-cleaning/`). Both are stamped per route in the machine plan. All other bracket tokens are business facts the IA does not supply (phone, address, geo, hours, profiles, logo). They must be resolved from real business facts before deployment, never shipped as literals.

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
      "name": "Spine Plumbing Co",
      "description": "[Business Description]",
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

### LOCATION Template (PLB only, no current route)

**Schema Type:** Plumber (branch) + inlined parentOrganization + WebPage in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Plumber",
      "@id": "[site-url]/locations/[city-slug]#location",
      "name": "Spine Plumbing Co - [City]",
      "url": "[page-url]",
      "parentOrganization": {
        "@type": "Plumber",
        "@id": "[site-url]#organization",
        "name": "Spine Plumbing Co",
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
      "@id": "[site-url]/locations/[city-slug]#webpage",
      "mainEntity": { "@id": "[site-url]/locations/[city-slug]#location" }
    }
  ]
}
```

---

### SERVICE Template

**Schema Type:** Plumber (compact) + Service in `@graph`. Bound by `/services/drain-cleaning/` with `[Service Name]` = Drain Cleaning and `[Area Name]` = Harrison.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Plumber",
      "@id": "[site-url]#organization",
      "name": "Spine Plumbing Co",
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
      "description": "[Service Description]"
    }
  ]
}
```

`[Service Description]` is a 15-20 word declarative description of the service.

---

### SERVICE-LOCATION Template (PLB only, no current route)

Same graph as SERVICE. `areaServed` is `{ "@type": "City", "name": "[Area Name]" }` where `[Area Name]` is the specific city or neighborhood of the page.

---

### SERVICE-AREA Template (SAB, no current route)

Same graph as SERVICE, with an administrative area:

```json
"areaServed": { "@type": "AdministrativeArea", "name": "[Area Name]" }
```

---

### SERVICE-AREA-COMBO Template (SAB, no current route)

Same graph as SERVICE. Only `areaServed` differs and uses an array:

```json
"areaServed": [
  { "@type": "AdministrativeArea", "name": "[Area Name]" },
  { "@type": "AdministrativeArea", "name": "[Additional Area Name]" }
]
```

---

### CUSTOM Template

**Schema Type:** Plumber (compact) + WebPage in `@graph`. Bound by `/thank-you/`.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Plumber",
      "@id": "[site-url]#organization",
      "name": "Spine Plumbing Co",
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

**SECONDARY-ABOUT (no current route):** Plumber (compact) + AboutPage in `@graph`. Same graph as CUSTOM with the second node replaced by:

```json
{
  "@type": "AboutPage",
  "@id": "[page-url]#webpage",
  "url": "[page-url]",
  "mainEntity": { "@id": "[site-url]#organization" }
}
```

**SECONDARY-CONTACT:** Plumber (compact) + ContactPage in `@graph`. Bound by `/contact/`.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Plumber",
      "@id": "[site-url]#organization",
      "name": "Spine Plumbing Co",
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

### BreadcrumbList

Add as an extra item in the same `@graph` array on every page except HOME. It references no `@id`, so it is structurally independent.

```json
{
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
    { "@type": "ListItem", "position": 2, "name": "[Page Name]", "item": "[page-url]" }
  ]
}
```

---

## LocalBusiness Subtypes

`Plumber` is the most specific Schema.org subtype for this business (HomeAndConstructionBusiness > Plumber). See the **Canonical LocalBusiness Subtypes Reference** in `libraries/schema-structured-data-guide.md`.

Full list: https://schema.org/LocalBusiness

---

## Implementation Notes

1. **Self-contained pages:** Every page includes both the business entity and page-specific schema in a single `@graph`. Google processes pages independently and cannot resolve cross-page `@id` references.
2. **Machine plan:** The `## Machine Plan` block is the only machine-read region and the authoritative summary of template bindings for downstream tooling.
3. **Consistent @id:** The organization `@id` is always `[site-url]#organization` (`https://spine.example.com#organization`) on every page. Never change it per page.
4. **Placement:** JSON-LD in one `<script type="application/ld+json">` within `<head>`, ideally in the first 14KB.
5. **Entity ordering:** Define the organization first in the `@graph` array, then the referencing entity (Service, WebPage, ContactPage).
6. **Compact vs Full:** Only the homepage carries the full organization (description, email, openingHoursSpecification, sameAs, priceRange, logo). Other pages use the compact version (name, url, telephone, address, geo).
7. **SAB address:** Spine Plumbing Co serves customers at their location. If the business keeps its street address private, omit `streetAddress` but keep `addressLocality`, `addressRegion`, and `postalCode` so `address` stays present.
8. **Validation:** After substituting all tokens, JSON-encode values (escape `"`, `\`, `/`, control characters, and `</script>` as `<\/script>`) and validate with `JSON.parse()` or Google's Rich Results Test before deployment.

---

## Handoff Notes

- **Deliverable:** Schema recommendations for all nine local template types, four IA routes bound
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title/description values
- **Notes:** Business facts (phone, email, address, geo, hours, sameAs profiles, price range, logo, business and service descriptions) are absent from the IA. Supply them through the schema facts input before page assembly. `/thank-you/` is noindex and still bound to CUSTOM, so its built page is verified against the plan.

---

## Machine Plan

This artifact ends with exactly one marked machine plan block. The block between the marker and its closing fence is the only machine-read region of this document. Prose and the fenced examples above are human documentation only.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "schema-recommendation@1.0.1",
  "tokens": [
    "site-url",
    "page-url",
    "page-name",
    "city-slug",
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
    "service-name",
    "service-description",
    "area-name",
    "additional-area-name"
  ],
  "templates": {
    "HOME": {
      "@type": ["Plumber", "WebPage"],
      "ids": {
        "organization": "[site-url]#organization",
        "webpage": "[site-url]#webpage"
      },
      "required_entities": ["Plumber", "WebPage"],
      "required_properties": {
        "Plumber": ["name", "description", "url", "telephone", "email", "address", "geo", "openingHoursSpecification", "sameAs", "priceRange", "logo"],
        "WebPage": ["url", "mainEntity"]
      },
      "required_relationships": [
        {"from": "webpage", "via": "mainEntity", "to": "organization"}
      ]
    },
    "LOCATION": {
      "@type": ["Plumber", "WebPage"],
      "ids": {
        "organization": "[site-url]#organization",
        "location": "[site-url]/locations/[city-slug]#location",
        "webpage": "[site-url]/locations/[city-slug]#webpage"
      },
      "required_entities": ["Plumber", "WebPage"],
      "required_properties": {
        "Plumber": ["name", "url", "parentOrganization", "address", "geo"],
        "WebPage": ["mainEntity"]
      },
      "required_relationships": [
        {"from": "location", "via": "parentOrganization", "to": "organization"},
        {"from": "webpage", "via": "mainEntity", "to": "location"}
      ]
    },
    "SERVICE": {
      "@type": ["Plumber", "Service"],
      "ids": {
        "organization": "[site-url]#organization",
        "service": "[page-url]#service"
      },
      "required_entities": ["Plumber", "Service"],
      "required_properties": {
        "Plumber": ["name", "url", "telephone", "address", "geo"],
        "Service": ["name", "provider", "areaServed", "description"]
      },
      "required_relationships": [
        {"from": "service", "via": "provider", "to": "organization"}
      ]
    },
    "SERVICE-LOCATION": {
      "@type": ["Plumber", "Service"],
      "ids": {
        "organization": "[site-url]#organization",
        "service": "[page-url]#service"
      },
      "required_entities": ["Plumber", "Service"],
      "required_properties": {
        "Plumber": ["name", "url", "telephone", "address", "geo"],
        "Service": ["name", "provider", "areaServed", "description"]
      },
      "required_relationships": [
        {"from": "service", "via": "provider", "to": "organization"}
      ]
    },
    "SERVICE-AREA": {
      "@type": ["Plumber", "Service"],
      "ids": {
        "organization": "[site-url]#organization",
        "service": "[page-url]#service"
      },
      "required_entities": ["Plumber", "Service"],
      "required_properties": {
        "Plumber": ["name", "url", "telephone", "address", "geo"],
        "Service": ["name", "provider", "areaServed", "description"]
      },
      "required_relationships": [
        {"from": "service", "via": "provider", "to": "organization"}
      ]
    },
    "SERVICE-AREA-COMBO": {
      "@type": ["Plumber", "Service"],
      "ids": {
        "organization": "[site-url]#organization",
        "service": "[page-url]#service"
      },
      "required_entities": ["Plumber", "Service"],
      "required_properties": {
        "Plumber": ["name", "url", "telephone", "address", "geo"],
        "Service": ["name", "provider", "areaServed", "description"]
      },
      "required_relationships": [
        {"from": "service", "via": "provider", "to": "organization"}
      ]
    },
    "CUSTOM": {
      "@type": ["Plumber", "WebPage"],
      "ids": {
        "organization": "[site-url]#organization",
        "webpage": "[page-url]#webpage"
      },
      "required_entities": ["Plumber", "WebPage"],
      "required_properties": {
        "Plumber": ["name", "url", "telephone", "address", "geo"],
        "WebPage": ["url", "mainEntity"]
      },
      "required_relationships": [
        {"from": "webpage", "via": "mainEntity", "to": "organization"}
      ]
    },
    "SECONDARY-ABOUT": {
      "@type": ["Plumber", "AboutPage"],
      "ids": {
        "organization": "[site-url]#organization",
        "webpage": "[page-url]#webpage"
      },
      "required_entities": ["Plumber", "AboutPage"],
      "required_properties": {
        "Plumber": ["name", "url", "telephone", "address", "geo"],
        "AboutPage": ["url", "mainEntity"]
      },
      "required_relationships": [
        {"from": "webpage", "via": "mainEntity", "to": "organization"}
      ]
    },
    "SECONDARY-CONTACT": {
      "@type": ["Plumber", "ContactPage"],
      "ids": {
        "organization": "[site-url]#organization",
        "webpage": "[page-url]#webpage"
      },
      "required_entities": ["Plumber", "ContactPage"],
      "required_properties": {
        "Plumber": ["name", "url", "telephone", "address", "geo"],
        "ContactPage": ["url", "mainEntity"]
      },
      "required_relationships": [
        {"from": "webpage", "via": "mainEntity", "to": "organization"}
      ]
    }
  },
  "routes": {
    "/": {
      "template": "HOME",
      "tokens": {
        "site-url": "https://spine.example.com",
        "page-url": "https://spine.example.com/",
        "page-name": "Home"
      }
    },
    "/services/drain-cleaning/": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://spine.example.com",
        "page-url": "https://spine.example.com/services/drain-cleaning/",
        "page-name": "Drain Cleaning",
        "service-name": "Drain Cleaning",
        "area-name": "Harrison"
      }
    },
    "/contact/": {
      "template": "SECONDARY-CONTACT",
      "tokens": {
        "site-url": "https://spine.example.com",
        "page-url": "https://spine.example.com/contact/",
        "page-name": "Contact"
      }
    },
    "/thank-you/": {
      "template": "CUSTOM",
      "tokens": {
        "site-url": "https://spine.example.com",
        "page-url": "https://spine.example.com/thank-you/",
        "page-name": "Thank You"
      }
    }
  }
}
```
