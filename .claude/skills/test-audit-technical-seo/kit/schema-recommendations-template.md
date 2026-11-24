---
created: [YYYY-MM-DD]
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: [Project Name]
business_type: [PLB|SAB|B2B|B2C|D2C|marketplace]
business_schema_type: [Specific Schema.org type]
status: complete
---

# Schema Recommendations: [Project Name]

> Schema patterns defined in `subroutines/planning/schema-recommendation.md`. See that file for the authoritative templates.

## Overview

This document provides JSON-LD structured data recommendations for each template type. Every page includes the organization entity alongside page-specific schemas in a single `@graph` array, ensuring all `@id` references resolve on the same page.

**Business Type:** [PLB|SAB|B2B|B2C|D2C|marketplace]
**Page Plan:** [path to page-plan.yaml]
**Wireframes:** [path to wireframes dir]

---

## Self-Contained Schema Pattern

Google processes structured data page-by-page; cross-page `@id` references are dangling pointers that Google cannot resolve. Each page must include the organization entity alongside page-specific schemas. This is not duplicate spam — each inclusion serves a semantic purpose (`provider`, `mainEntity`, `parentOrganization`). The `@id` remains consistent across pages (`[site-url]#organization`) for entity identity; only the property depth varies (full on HOME, compact elsewhere).

---

## Schema by Template Type

### HOME Template

**Schema Type:** [Business_Schema_Type] (full) + WebPage in `@graph`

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

### LOCATION Template

**Schema Type:** [Business_Schema_Type] (branch) + inlined parentOrganization + WebPage in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "[Business_Schema_Type]",
      "@id": "[site-url]/locations/[city-slug]#location",
      "name": "[Business Name] - [City]",
      "url": "[site-url]/locations/[city-slug]",
      "telephone": "[Location_Phone]",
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
        "postalCode": "[ZIP]",
        "addressCountry": "US"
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

**Schema Type:** [Business_Schema_Type] (compact) + Service in `@graph`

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
        "postalCode": "[ZIP]",
        "addressCountry": "US"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": "[LAT]",
        "longitude": "[LONG]"
      }
    },
    {
      "@type": "Service",
      "@id": "[site-url]/services/[service-slug]#service",
      "name": "[Service Name]",
      "description": "[Service description]",
      "url": "[site-url]/services/[service-slug]",
      "provider": { "@id": "[site-url]#organization" },
      "areaServed": {
        "@type": "City",
        "name": "[City]"
      },
      "serviceType": "[Service category]"
    }
  ]
}
```

---

### SERVICE-LOCATION Template

**Schema Type:** [Business_Schema_Type] (compact) + Service in `@graph`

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
        "postalCode": "[ZIP]",
        "addressCountry": "US"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": "[LAT]",
        "longitude": "[LONG]"
      }
    },
    {
      "@type": "Service",
      "@id": "[site-url]/services/[service-slug]/[city-slug]#service",
      "name": "[Service Name] in [City]",
      "description": "[Location-specific service description]",
      "url": "[site-url]/services/[service-slug]/[city-slug]",
      "provider": { "@id": "[site-url]#organization" },
      "areaServed": {
        "@type": "City",
        "name": "[City]"
      },
      "serviceType": "[Service category]"
    }
  ]
}
```

---

### SERVICE-AREA Template (SAB only)

**Schema Type:** [Business_Schema_Type] (compact) + Service in `@graph`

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
        "postalCode": "[ZIP]",
        "addressCountry": "US"
      }
    },
    {
      "@type": "Service",
      "@id": "[site-url]/service-areas/[area-slug]#service",
      "name": "[Service] in [County]",
      "description": "[Area-specific description]",
      "url": "[site-url]/service-areas/[area-slug]",
      "provider": { "@id": "[site-url]#organization" },
      "areaServed": {
        "@type": "AdministrativeArea",
        "name": "[County Name]"
      }
    }
  ]
}
```

**SERVICE-AREA-COMBO note:** For combo pages serving multiple areas, the only difference is `areaServed` uses an array of `AdministrativeArea`:
```json
"areaServed": [
  { "@type": "AdministrativeArea", "name": "[County 1]" },
  { "@type": "AdministrativeArea", "name": "[County 2]" }
]
```

---

### CUSTOM Template

**Schema Type:** [Business_Schema_Type] (compact) + WebPage in `@graph`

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
        "postalCode": "[ZIP]",
        "addressCountry": "US"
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

**About Page:** [Business_Schema_Type] (compact) + AboutPage in `@graph`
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
        "postalCode": "[ZIP]",
        "addressCountry": "US"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": "[LAT]",
        "longitude": "[LONG]"
      }
    },
    {
      "@type": "AboutPage",
      "@id": "[site-url]/about#webpage",
      "url": "[site-url]/about",
      "mainEntity": { "@id": "[site-url]#organization" }
    }
  ]
}
```

**Contact Page:** [Business_Schema_Type] (compact) + ContactPage in `@graph`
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
        "postalCode": "[ZIP]",
        "addressCountry": "US"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": "[LAT]",
        "longitude": "[LONG]"
      }
    },
    {
      "@type": "ContactPage",
      "@id": "[site-url]/contact#webpage",
      "url": "[site-url]/contact",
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
  "scope": "local|national|ecommerce",
  "producer_revision": "<subroutine>@<version>",
  "tokens": ["site-url", "business-name", "..."],
  "templates": { "<NAME>": {"graph": [{"@type": "...", "@id": "<@id pattern>", "...": "..."}]} },
  "routes": { "/route": {"template": "<NAME>", "tokens": {"<name>": "<value>"}} }
}
```

Emit it per the producing subroutine's **Machine plan** spec. Each `templates` entry is `{ "graph": [...] }` carrying that template's entity array verbatim — the same objects the prose example above shows inside its `@graph`, bracket tokens untouched. The graph is the only authored form: requirement metadata (ids, entities, properties, relationships) is derived from it by the plan reader, never authored separately. `routes` binds every page-plan route to the template its route view's `template_type` names, and `tokens` lists the canonical name of every bracket token the plan uses (`[site-url]` → `site-url`). Properties that take different values use different tokens: opening-hours `opens` is `[Opens]` and `closes` is `[Closes]`, never one shared token.

Each route's `geo` comes from its office's coordinates in `facts/office-coordinates.yaml`. When that office has coordinates, the route binds the base template and its `tokens` set `lat` and `long` to those numbers as strings. When the office has none, the route binds the same template name with the `-NO-GEO` suffix (for example `LOCATION-NO-GEO`). That variant's graph is the base graph with every `geo` key removed, and `templates` carries it only when a route binds it. `SERVICE-AREA` and `SERVICE-AREA-COMBO` carry no `geo`.

---

## Schema Sources

After the machine plan, one marked sources block ties every top-level graph entity of each planned route's template to a section of that route or a business record.

<!-- schema-sources:v1 -->
```json
{
  "routes": {
    "/route": {
      "[site-url]#organization": { "fact": "business/info.md" },
      "[page-url]#service": { "section": "<section id from the route's sections>" }
    }
  }
}
```

Key each entity by its `@id` exactly as the template graph writes it. A `section` must be in that route's own `sections` list. A `fact` names a file under `business_data_path`, optionally with `#key.path` (for example `facts/trust.yaml#disclosures`), and must resolve to a non-blank value.

---

## LocalBusiness Subtypes

Choose the most specific subtype for `@type`. See the **Canonical LocalBusiness Subtypes Reference** in `libraries/schema-structured-data-guide.md` for the full categorized list.

Full list: https://schema.org/LocalBusiness

---

## Implementation Notes

1. **Self-contained pages:** Every page includes both the business entity and page-specific schema in a single `@graph`. Google processes pages independently and cannot resolve cross-page `@id` references.
2. **Machine plan:** Fill the `## Machine Plan` block — it is the only machine-read region; its `templates.<NAME>.graph` is the authoritative entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The organization `@id` is always `[site-url]#organization` on every page (`[site-url]` = `[Home_URL]` = the homepage base URL). Never change the `@id` per page — this causes entity fragmentation.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`, ideally in the first 14KB.
5. **Entity ordering:** Define the referenced entity (organization) first in the `@graph` array, then the referencing entity (Service, WebPage, etc.).
6. **Compact vs Full:** Only the homepage needs the full organization schema (with openingHours, sameAs, priceRange, logo, email, description); other pages use the compact version (name, url, telephone, address, geo). `geo` values come from the plan's route tokens. SAB templates and `-NO-GEO` variants carry no `geo`.
7. **BreadcrumbList:** Include in the same `@graph` array for consistency.
8. **Validation:** After substituting all placeholders, JSON-encode values and validate with `JSON.parse()` or Google's Rich Results Test before deployment.

---

## Handoff Notes

- **Deliverable:** Schema recommendations for all template types
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title/description values
- **Notes:** [Any special schema considerations]
