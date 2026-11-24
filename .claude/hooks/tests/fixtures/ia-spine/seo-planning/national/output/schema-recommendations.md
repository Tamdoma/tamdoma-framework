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

> Schema patterns defined in `subroutines/planning/national-schema-recommendation.md` (version 1.0.2). See that file for the authoritative templates.

## Overview

This document provides JSON-LD structured data recommendations for each national template type. Every page carries the Organization entity alongside its page-specific schema in a single `@graph` array, so every `@id` reference resolves on the same page.

**Business Type:** B2B (`facts/market.yaml#business_model`, `business/info.md`)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/national/

| Route | Template type | Bound template | Primary schema |
|-------|---------------|----------------|----------------|
| / | HOME | HOME | Organization (full), WebSite |
| /solutions/payroll-processing | SOLUTION | SOLUTION | SoftwareApplication |

---

## Self-Contained Schema Pattern

Google processes structured data page by page and cannot resolve cross-page `@id` references. Each page therefore includes the Organization entity. The `@id` stays `[site-url]#organization` on every page. Only the property depth varies: full on HOME, compact (`name`, `url`) elsewhere.

National scope uses `Organization`, never a LocalBusiness subtype. FAQPage is not used: FAQ rich results stopped 2026-05, so the home page `faq` section gets no FAQPage entity.

---

## Schema by Template Type

### HOME Template

**Schema Type:** Organization (full) + WebSite + WebPage + BreadcrumbList in `@graph`

The WebSite entity carries no `potentialAction` (SearchAction). No business record or page plan route describes site search.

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
      "publisher": { "@id": "[site-url]#organization" }
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "name": "[page-name]",
      "isPartOf": { "@id": "[site-url]#website" },
      "about": { "@id": "[site-url]#organization" },
      "breadcrumb": { "@id": "[current-url]#breadcrumb" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }
      ]
    }
  ]
}
```

---

### SOLUTION Template

**Schema Type:** Organization (compact) + WebPage + BreadcrumbList + SoftwareApplication in `@graph`

B2B software (`business/info.md`: payroll and HR software), so SoftwareApplication, not Product. The trail is Home > page: `/solutions` is the page plan's `tree_parent` but is not a planned route, so it gets no breadcrumb item.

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
      "mainEntity": { "@id": "[current-url]#product" },
      "breadcrumb": { "@id": "[current-url]#breadcrumb" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }
      ]
    },
    {
      "@type": "SoftwareApplication",
      "@id": "[current-url]#product",
      "name": "[solution-name]",
      "description": "[solution-description]",
      "url": "[current-url]",
      "brand": { "@id": "[site-url]#organization" }
    }
  ]
}
```

---

### Other National Templates

No page plan route binds these yet. Their full graphs are in the machine plan below.

| Template | Primary schema | Secondary schema | Notes |
|----------|----------------|------------------|-------|
| INDUSTRY | WebPage | BreadcrumbList, Organization (compact) | WebPage `about` names the industry |
| RESOURCE | Article | WebPage, BreadcrumbList, Organization (compact) | Use BlogPosting instead of Article for date-driven blog posts. Company author is acceptable for B2B. |
| CASE-STUDY | Article | WebPage, BreadcrumbList, Organization (compact) | `about` names the customer |
| PRICING | WebPage | BreadcrumbList, Organization (compact) | No Product schema on a pricing overview |
| SECONDARY-ABOUT | AboutPage | BreadcrumbList, Organization (compact) | `about` references the on-page Organization |
| SECONDARY-CONTACT | ContactPage | BreadcrumbList, Organization (compact) | Organization mirrors the HOME `contactPoint` |
| SECONDARY-OTHER | WebPage | BreadcrumbList, Organization (compact) | Legal, careers and similar pages |

No AggregateRating or Review schema on any template: B2B, and no business record holds reviews.

---

## Machine Plan

This artifact carries exactly one marked machine plan block, placed after the prose and before the sources block. The block between the marker and its closing fence is the only machine-read region of this document.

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
    "solution-name",
    "solution-description",
    "industry-name",
    "parent-section",
    "parent-url",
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
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "isPartOf": { "@id": "[site-url]#website" },
          "about": { "@id": "[site-url]#organization" },
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }
          ]
        }
      ]
    },
    "SOLUTION": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        {
          "@type": "WebPage",
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "mainEntity": { "@id": "[current-url]#product" },
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]" }
          ]
        },
        {
          "@type": "SoftwareApplication",
          "@id": "[current-url]#product",
          "name": "[solution-name]",
          "description": "[solution-description]",
          "url": "[current-url]",
          "brand": { "@id": "[site-url]#organization" }
        }
      ]
    },
    "INDUSTRY": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        {
          "@type": "WebPage",
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "about": { "@type": "Thing", "name": "[industry-name]" },
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[parent-section]", "item": "[parent-url]" },
            { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[current-url]" }
          ]
        }
      ]
    },
    "RESOURCE": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        {
          "@type": "WebPage",
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "mainEntity": { "@id": "[current-url]#article" },
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[parent-section]", "item": "[parent-url]" },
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
        {
          "@type": "WebPage",
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "mainEntity": { "@id": "[current-url]#article" },
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[parent-section]", "item": "[parent-url]" },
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
        {
          "@type": "WebPage",
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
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
        {
          "@type": "AboutPage",
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "about": { "@id": "[site-url]#organization" },
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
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
        {
          "@type": "ContactPage",
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "about": { "@id": "[site-url]#organization" },
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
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
        {
          "@type": "WebPage",
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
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
      "tokens": { "business-name": "Ledgerline Payroll", "page-name": "Home" }
    },
    "/solutions/payroll-processing": {
      "template": "SOLUTION",
      "tokens": {
        "business-name": "Ledgerline Payroll",
        "page-name": "Payroll Processing",
        "solution-name": "Payroll Processing",
        "solution-description": "Weekly, biweekly and monthly payroll with direct deposit."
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
      "[site-url]#organization": { "fact": "business/info.md" },
      "[site-url]#website": { "fact": "business/info.md" },
      "[current-url]#webpage": { "section": "hero" },
      "[current-url]#breadcrumb": { "section": "hero" }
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
3. **Consistent @id:** The Organization `@id` is always `[site-url]#organization`. On HOME, `[current-url]` equals `[site-url]`.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity ordering:** The Organization comes first in every `@graph`, then the entities that reference it.
6. **Validation:** After substituting all tokens, JSON-encode values and validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results) or the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for all national template types, two bound routes
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Unfilled tokens:** No business record gives the site URL, logo URL or social profile URLs. `[site-url]`, `[current-url]`, `[logo-url]` and `[social-urls]` must be supplied before build. If the client has no social profiles, drop `sameAs` from the HOME Organization rather than fill it.
- **No offers on SoftwareApplication:** `facts/trust.yaml#pricing_stance` states per-employee monthly pricing with no figures, so the SOLUTION graph carries no `offers`. Add `offers` once a price record exists.
