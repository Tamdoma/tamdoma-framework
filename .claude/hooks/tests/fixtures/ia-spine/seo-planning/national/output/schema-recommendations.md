---
created: 2026-11-24
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: Ledgerline Payroll national website
business_type: B2B
business_schema_type: Organization
status: complete
---

# Schema Recommendations: Ledgerline Payroll national website

> Schema patterns defined in `subroutines/planning/national-schema-recommendation.md` (version 1.0.2).

## Overview

This document provides JSON-LD structured data recommendations for each national template type. Every page includes the Organization entity alongside page-specific schemas in a single `@graph` array, so all `@id` references resolve on the same page.

**Business Type:** B2B (`facts/market.yaml#business_model`)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/national/

| Route | template_type | Bound template | Schema types |
|-------|---------------|----------------|--------------|
| / | HOME | HOME | Organization (full), WebSite, WebPage, BreadcrumbList |
| /solutions/payroll-processing | SOLUTION | SOLUTION | Organization (compact), WebPage, BreadcrumbList, SoftwareApplication |

---

## Self-Contained Schema Pattern

Google processes structured data page by page and cannot resolve cross-page `@id` references. Each page carries the Organization entity with the same `@id` (`[site-url]#organization`). Only the property depth varies: full on HOME, compact (name, url) elsewhere. National scope uses Organization, never a LocalBusiness subtype.

---

## Schema by Template Type

### HOME Template

**Schema Type:** Organization (full) + WebSite + WebPage + BreadcrumbList

WebSite carries no `potentialAction` SearchAction: no site search exists in the page plan. Add one only when site search ships.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "[business-name]",
      "url": "[site-url]",
      "logo": { "@type": "ImageObject", "url": "[logo-url]" },
      "sameAs": ["[social-urls]"],
      "contactPoint": { "@type": "ContactPoint", "contactType": "customer service", "availableLanguage": "English" }
    },
    {
      "@type": "WebSite",
      "@id": "[site-url]#website",
      "url": "[site-url]",
      "name": "[business-name]",
      "publisher": { "@id": "[site-url]#organization" }
    },
    {
      "@type": "WebPage",
      "@id": "[site-url]#webpage",
      "url": "[site-url]",
      "isPartOf": { "@id": "[site-url]#website" },
      "about": { "@id": "[site-url]#organization" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[site-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }
      ]
    }
  ]
}
```

---

### SOLUTION Template

**Schema Type:** Organization (compact) + WebPage + BreadcrumbList + SoftwareApplication

B2B rule: SoftwareApplication, since `business/info.md` names Ledgerline Payroll as payroll and HR software. `applicationCategory` is the schema.org value `BusinessApplication`. The provider link uses `publisher`, because `brand` is not a SoftwareApplication property. The breadcrumb has two levels: the page plan has no `/solutions` route, so a middle item would link to a page that does not exist.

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
      "mainEntity": { "@id": "[current-url]#product" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[solution-name]", "item": "[current-url]" }
      ]
    },
    {
      "@type": "SoftwareApplication",
      "@id": "[current-url]#product",
      "name": "[solution-name]",
      "description": "[solution-description]",
      "url": "[current-url]",
      "applicationCategory": "BusinessApplication",
      "publisher": { "@id": "[site-url]#organization" }
    }
  ]
}
```

---

### INDUSTRY Template (no planned route)

**Schema Type:** Organization (compact) + WebPage with `about` + BreadcrumbList

```json
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
    { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "about": { "@type": "Thing", "name": "[industry-name]" } },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[parent-name]", "item": "[parent-url]" },
        { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[current-url]" }
      ]
    }
  ]
}
```

### RESOURCE Template (no planned route)

**Schema Type:** Organization (compact) + WebPage + BreadcrumbList + Article. Use BlogPosting for date-driven posts.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
    { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": { "@id": "[current-url]#article" } },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[parent-name]", "item": "[parent-url]" },
        { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[current-url]" }
      ]
    },
    {
      "@type": "Article",
      "@id": "[current-url]#article",
      "headline": "[headline]",
      "author": { "@id": "[site-url]#organization" },
      "publisher": { "@id": "[site-url]#organization" },
      "datePublished": "[date-published]",
      "dateModified": "[date-modified]"
    }
  ]
}
```

### CASE-STUDY Template (no planned route)

**Schema Type:** Organization (compact) + WebPage + BreadcrumbList + Article with `about` naming the customer

```json
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
    { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": { "@id": "[current-url]#article" } },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[parent-name]", "item": "[parent-url]" },
        { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[current-url]" }
      ]
    },
    {
      "@type": "Article",
      "@id": "[current-url]#article",
      "headline": "[headline]",
      "author": { "@id": "[site-url]#organization" },
      "datePublished": "[date-published]",
      "about": { "@type": "Organization", "name": "[customer-name]" }
    }
  ]
}
```

### PRICING Template (no planned route)

**Schema Type:** Organization (compact) + WebPage + BreadcrumbList. No Product schema on a pricing overview.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
    { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "about": { "@id": "[site-url]#organization" } },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }
      ]
    }
  ]
}
```

### SECONDARY Templates (no planned route)

**About (SECONDARY-ABOUT):** Organization (compact) + AboutPage + BreadcrumbList. **Contact (SECONDARY-CONTACT):** Organization (compact, with `contactPoint`) + ContactPage + BreadcrumbList. **Other (SECONDARY-OTHER):** Organization (compact) + WebPage + BreadcrumbList. The exact graphs are in the machine plan below.

---

## Not Recommended

- **FAQPage:** not used. FAQ rich results stopped in 2026-05, so the HOME `faq` section gets no FAQPage entity.
- **Offers on SoftwareApplication:** omitted. `facts/trust.yaml#pricing_stance` states per-employee monthly pricing with no figure, and no pricing route is planned. Add an `offers` entity once a published price exists. Without `offers` the SoftwareApplication is semantic only and not eligible for a software rich result.
- **Review / AggregateRating:** not used (B2B rule, and no record holds reviews).
- **LocalBusiness:** not used (national scope). The served states in `business/info.md` do not change the root type.

---

## Machine Plan

The marked block below is the only machine-read region of this document. The examples above are human documentation.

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
    "solution-name",
    "solution-description",
    "page-name",
    "parent-name",
    "parent-url",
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
          "logo": { "@type": "ImageObject", "url": "[logo-url]" },
          "sameAs": ["[social-urls]"],
          "contactPoint": { "@type": "ContactPoint", "contactType": "customer service", "availableLanguage": "English" }
        },
        {
          "@type": "WebSite",
          "@id": "[site-url]#website",
          "url": "[site-url]",
          "name": "[business-name]",
          "publisher": { "@id": "[site-url]#organization" }
        },
        {
          "@type": "WebPage",
          "@id": "[site-url]#webpage",
          "url": "[site-url]",
          "isPartOf": { "@id": "[site-url]#website" },
          "about": { "@id": "[site-url]#organization" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[site-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }
          ]
        }
      ]
    },
    "SOLUTION": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": { "@id": "[current-url]#product" } },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[solution-name]", "item": "[current-url]" }
          ]
        },
        {
          "@type": "SoftwareApplication",
          "@id": "[current-url]#product",
          "name": "[solution-name]",
          "description": "[solution-description]",
          "url": "[current-url]",
          "applicationCategory": "BusinessApplication",
          "publisher": { "@id": "[site-url]#organization" }
        }
      ]
    },
    "INDUSTRY": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "about": { "@type": "Thing", "name": "[industry-name]" } },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[parent-name]", "item": "[parent-url]" },
            { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[current-url]" }
          ]
        }
      ]
    },
    "RESOURCE": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": { "@id": "[current-url]#article" } },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[parent-name]", "item": "[parent-url]" },
            { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[current-url]" }
          ]
        },
        {
          "@type": "Article",
          "@id": "[current-url]#article",
          "headline": "[headline]",
          "author": { "@id": "[site-url]#organization" },
          "publisher": { "@id": "[site-url]#organization" },
          "datePublished": "[date-published]",
          "dateModified": "[date-modified]"
        }
      ]
    },
    "CASE-STUDY": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": { "@id": "[current-url]#article" } },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[parent-name]", "item": "[parent-url]" },
            { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[current-url]" }
          ]
        },
        {
          "@type": "Article",
          "@id": "[current-url]#article",
          "headline": "[headline]",
          "author": { "@id": "[site-url]#organization" },
          "datePublished": "[date-published]",
          "about": { "@type": "Organization", "name": "[customer-name]" }
        }
      ]
    },
    "PRICING": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "about": { "@id": "[site-url]#organization" } },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }
          ]
        }
      ]
    },
    "SECONDARY-ABOUT": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "AboutPage", "@id": "[current-url]#webpage", "url": "[current-url]", "about": { "@id": "[site-url]#organization" } },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }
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
          "contactPoint": { "@type": "ContactPoint", "contactType": "customer service", "availableLanguage": "English" }
        },
        { "@type": "ContactPage", "@id": "[current-url]#webpage", "url": "[current-url]", "about": { "@id": "[site-url]#organization" } },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }
          ]
        }
      ]
    },
    "SECONDARY-OTHER": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]" },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }
          ]
        }
      ]
    }
  },
  "routes": {
    "/": {
      "template": "HOME",
      "tokens": { "business-name": "Ledgerline Payroll" }
    },
    "/solutions/payroll-processing": {
      "template": "SOLUTION",
      "tokens": {
        "business-name": "Ledgerline Payroll",
        "solution-name": "Payroll Processing",
        "solution-description": "Runs weekly, biweekly and monthly payroll with direct deposit."
      }
    }
  }
}
```

---

## Schema Sources

Each top-level entity of each planned route's template cites a section of that route or a business record.

<!-- schema-sources:v1 -->
```json
{
  "routes": {
    "/": {
      "[site-url]#organization": { "fact": "business/info.md" },
      "[site-url]#website": { "fact": "business/info.md" },
      "[site-url]#webpage": { "section": "hero" },
      "[site-url]#breadcrumb": { "section": "hero" }
    },
    "/solutions/payroll-processing": {
      "[site-url]#organization": { "fact": "business/info.md" },
      "[current-url]#webpage": { "section": "hero" },
      "[current-url]#breadcrumb": { "section": "hero" },
      "[current-url]#product": { "fact": "solutions/payroll-processing.md" }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** Every page includes the Organization entity and its page-specific schema in one `@graph`.
2. **Machine plan:** `templates.<NAME>.graph` is the entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The Organization `@id` is always `[site-url]#organization`.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity ordering:** Organization first, then the entities that reference it.
6. **Validation:** After substituting all tokens, JSON-encode values and validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 9 national template types, 2 bound routes
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Open token values:** No business record holds the site URL (`site-url`, `current-url`), a logo URL (`logo-url`) or social profiles (`social-urls`). Supply them at build. If no social profiles exist, drop `sameAs` rather than fill it.
