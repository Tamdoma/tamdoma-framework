---
created: 2026-11-25
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: national
business_type: B2B
business_schema_type: Organization
status: complete
---

# Schema Recommendations: national

> Schema patterns defined in `subroutines/planning/national-schema-recommendation.md` (version 1.0.2).

## Overview

JSON-LD recommendations for each national template type. Every page carries the Organization entity in one `@graph` array with its page-specific entities, so every `@id` reference resolves on the same page.

**Business Type:** B2B (`facts/market.yaml#business_model`)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/national/

| Route | template_type | Bound Template | Entities |
|-------|---------------|----------------|----------|
| / | HOME | HOME | Organization (full), WebSite, WebPage, BreadcrumbList |
| /solutions/payroll-processing | SOLUTION | SOLUTION | Organization (compact), WebPage, BreadcrumbList, SoftwareApplication |

---

## Self-Contained Schema Pattern

Google reads structured data page by page and cannot resolve cross-page `@id` references. The Organization `@id` stays `[site-url]#organization` on every page. Only its depth changes: full on HOME, compact (`name`, `url`) elsewhere. The WebSite entity exists on HOME only, so inner-page WebPage entities carry no `isPartOf` pointer to it.

---

## Schema by Template Type

### HOME

Organization (full) + WebSite + WebPage + BreadcrumbList. No `SearchAction`: no business record or wireframe section names site search.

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
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "name": "[current-page]",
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

### SOLUTION

Organization (compact) + WebPage + BreadcrumbList + SoftwareApplication. B2B SaaS (`business/info.md`: "payroll and HR software") selects SoftwareApplication over Product. The breadcrumb has two levels because the page plan's `tree_parent: /solutions` is not a planned route, and a breadcrumb item must not point at a page that does not exist. `publisher` links the software to the Organization because `brand` is not a SoftwareApplication property.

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
      "name": "[current-page]",
      "about": { "@id": "[current-url]#product" },
      "breadcrumb": { "@id": "[current-url]#breadcrumb" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[current-page]", "item": "[current-url]" }
      ]
    },
    {
      "@type": "SoftwareApplication",
      "@id": "[current-url]#product",
      "name": "[current-page]",
      "description": "[description]",
      "url": "[current-url]",
      "applicationCategory": "BusinessApplication",
      "offers": { "@type": "Offer", "price": "[price]", "priceCurrency": "USD" },
      "publisher": { "@id": "[site-url]#organization" }
    }
  ]
}
```

### Unbound Templates

INDUSTRY, RESOURCE, CASE-STUDY, PRICING, SECONDARY-ABOUT, SECONDARY-CONTACT and SECONDARY-OTHER are declared in the machine plan per the subroutine. No page-plan route binds them. Each carries Organization (compact), the page type's primary entity from the section 3 mapping, and a three-level BreadcrumbList. PRICING uses WebPage, never Product. FAQPage is not used anywhere.

---

## Machine Plan

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "national-schema-recommendation@1.0.2",
  "tokens": ["site-url", "business-name", "current-url", "current-page", "logo-url", "social-urls", "description", "price", "parent-section", "parent-url", "industry", "headline", "author", "date-published", "date-modified", "customer"],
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
          "name": "[current-page]",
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
          "name": "[current-page]",
          "about": { "@id": "[current-url]#product" },
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[current-page]", "item": "[current-url]" }
          ]
        },
        {
          "@type": "SoftwareApplication",
          "@id": "[current-url]#product",
          "name": "[current-page]",
          "description": "[description]",
          "url": "[current-url]",
          "applicationCategory": "BusinessApplication",
          "offers": { "@type": "Offer", "price": "[price]", "priceCurrency": "USD" },
          "publisher": { "@id": "[site-url]#organization" }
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
          "name": "[current-page]",
          "about": "[industry]",
          "publisher": { "@id": "[site-url]#organization" },
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[parent-section]", "item": "[parent-url]" },
            { "@type": "ListItem", "position": 3, "name": "[current-page]", "item": "[current-url]" }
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
          "name": "[current-page]",
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[parent-section]", "item": "[parent-url]" },
            { "@type": "ListItem", "position": 3, "name": "[current-page]", "item": "[current-url]" }
          ]
        },
        {
          "@type": "Article",
          "@id": "[current-url]#article",
          "headline": "[headline]",
          "author": { "@id": "[site-url]#organization" },
          "datePublished": "[date-published]",
          "dateModified": "[date-modified]",
          "publisher": { "@id": "[site-url]#organization" },
          "mainEntityOfPage": { "@id": "[current-url]#webpage" }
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
          "name": "[current-page]",
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[parent-section]", "item": "[parent-url]" },
            { "@type": "ListItem", "position": 3, "name": "[current-page]", "item": "[current-url]" }
          ]
        },
        {
          "@type": "Article",
          "@id": "[current-url]#article",
          "headline": "[headline]",
          "author": { "@id": "[site-url]#organization" },
          "datePublished": "[date-published]",
          "about": "[customer]",
          "publisher": { "@id": "[site-url]#organization" },
          "mainEntityOfPage": { "@id": "[current-url]#webpage" }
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
          "name": "[current-page]",
          "publisher": { "@id": "[site-url]#organization" },
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[current-page]", "item": "[current-url]" }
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
          "name": "[current-page]",
          "about": { "@id": "[site-url]#organization" },
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[current-page]", "item": "[current-url]" }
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
          "name": "[current-page]",
          "about": { "@id": "[site-url]#organization" },
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[current-page]", "item": "[current-url]" }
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
          "name": "[current-page]",
          "publisher": { "@id": "[site-url]#organization" },
          "breadcrumb": { "@id": "[current-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[current-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[current-page]", "item": "[current-url]" }
          ]
        }
      ]
    }
  },
  "routes": {
    "/": { "template": "HOME", "tokens": { "business-name": "Ledgerline Payroll", "current-page": "Home" } },
    "/solutions/payroll-processing": {
      "template": "SOLUTION",
      "tokens": {
        "business-name": "Ledgerline Payroll",
        "current-page": "Payroll Processing",
        "description": "Runs weekly, biweekly and monthly payroll with direct deposit."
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

1. **Self-contained pages:** Every page emits its bound template's graph in one `<script type="application/ld+json">` within `<head>`.
2. **Consistent @id:** The Organization `@id` is always `[site-url]#organization`.
3. **Entity ordering:** Organization first, then the entities that reference it.
4. **Validation:** After token substitution, JSON-encode values and validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 2 routes, 9 declared templates
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Unresolved tokens with no business record:** `site-url` (no domain record), `logo-url`, `social-urls`, `price`. `facts/trust.yaml#pricing_stance` states per-employee monthly pricing with no figure. Supply these through business records before build, or drop the `logo`, `sameAs` and `offers` properties. Do not ship placeholder values.
