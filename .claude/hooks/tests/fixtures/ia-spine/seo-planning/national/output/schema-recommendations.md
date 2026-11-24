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

> Schema patterns follow `subroutines/planning/national-schema-recommendation.md` (version 1.0.2).

## Overview

This document gives the JSON-LD for each national template type. Every page carries the Organization entity with its page-specific entities in one `@graph` array, so every `@id` reference resolves on the same page.

**Business Type:** B2B (`business/info.md`, `facts/market.yaml#business_model`)
**Root entity:** Organization. National scope uses no LocalBusiness type.
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/national/

| Route | Template type | Entities |
|-------|---------------|----------|
| / | HOME | Organization (full), WebSite, WebPage, BreadcrumbList |
| /solutions/payroll-processing | SOLUTION | Organization (compact), WebPage, SoftwareApplication, BreadcrumbList |

---

## Self-Contained Schema Pattern

Google reads structured data page by page and cannot resolve cross-page `@id` references. Each page defines the Organization itself. The `@id` stays `[site-url]#organization` on every page. Only the property depth changes: full on HOME, compact elsewhere.

---

## Schema by Template Type

### HOME Template

**Schema Type:** Organization (full) + WebSite + WebPage + BreadcrumbList

`potentialAction` (SearchAction) is left out. The page plan has no site search page.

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
      "@id": "[site-url]#webpage",
      "url": "[site-url]",
      "name": "[page-name]",
      "isPartOf": { "@id": "[site-url]#website" },
      "about": { "@id": "[site-url]#organization" },
      "breadcrumb": { "@id": "[site-url]#breadcrumb" }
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

**Schema Type:** Organization (compact) + WebPage + SoftwareApplication + BreadcrumbList

B2B SaaS, so the solution entity is SoftwareApplication. It links to the Organization through `publisher`, because `brand` is not a SoftwareApplication property. The breadcrumb has two levels: `/solutions` is the page plan's tree parent but is not a planned route, so linking it would point at a missing page.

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
      "breadcrumb": { "@id": "[current-url]#breadcrumb" },
      "publisher": { "@id": "[site-url]#organization" }
    },
    {
      "@type": "SoftwareApplication",
      "@id": "[current-url]#product",
      "name": "[page-name]",
      "description": "[page-description]",
      "applicationCategory": "BusinessApplication",
      "publisher": { "@id": "[site-url]#organization" },
      "offers": { "@type": "Offer", "price": "[price]", "priceCurrency": "USD" }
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
```

---

### Other National Templates

No page-plan route uses these yet. Their full graphs are in the machine plan below.

| Template | Entities | Notes |
|----------|----------|-------|
| INDUSTRY | Organization (compact), WebPage, BreadcrumbList | WebPage `about` names the industry. |
| RESOURCE | Organization (compact), WebPage, Article, BreadcrumbList | Article with company author (B2B). |
| CASE-STUDY | Organization (compact), WebPage, Article, BreadcrumbList | Article `about` names the customer. |
| PRICING | Organization (compact), WebPage, BreadcrumbList | No Product schema on a pricing overview. |
| SECONDARY-ABOUT | Organization (compact), AboutPage, BreadcrumbList | AboutPage `about` points to the same-page Organization. |
| SECONDARY-CONTACT | Organization (compact, with `contactPoint`), ContactPage, BreadcrumbList | Organization mirrors the HOME `contactPoint`. |
| SECONDARY-OTHER | Organization (compact), WebPage, BreadcrumbList | Legal, careers and similar pages. |

FAQPage is not used on any template. The `faq` sections on both routes stay plain content.

---

## Machine Plan

This block is the only machine-read region of the document.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "national-schema-recommendation@1.0.2",
  "tokens": [
    "site-url",
    "current-url",
    "business-name",
    "logo-url",
    "social-urls",
    "page-name",
    "page-description",
    "price",
    "parent-section",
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
          "name": "[page-name]",
          "isPartOf": { "@id": "[site-url]#website" },
          "about": { "@id": "[site-url]#organization" },
          "breadcrumb": { "@id": "[site-url]#breadcrumb" }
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
        {
          "@type": "WebPage",
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "mainEntity": { "@id": "[current-url]#product" },
          "breadcrumb": { "@id": "[current-url]#breadcrumb" },
          "publisher": { "@id": "[site-url]#organization" }
        },
        {
          "@type": "SoftwareApplication",
          "@id": "[current-url]#product",
          "name": "[page-name]",
          "description": "[page-description]",
          "applicationCategory": "BusinessApplication",
          "publisher": { "@id": "[site-url]#organization" },
          "offers": { "@type": "Offer", "price": "[price]", "priceCurrency": "USD" }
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
    "INDUSTRY": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        {
          "@type": "WebPage",
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "about": { "@type": "Thing", "name": "[industry-name]" },
          "breadcrumb": { "@id": "[current-url]#breadcrumb" },
          "publisher": { "@id": "[site-url]#organization" }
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
          "@type": "Article",
          "@id": "[current-url]#article",
          "headline": "[headline]",
          "author": { "@id": "[site-url]#organization" },
          "publisher": { "@id": "[site-url]#organization" },
          "datePublished": "[date-published]",
          "dateModified": "[date-modified]"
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
          "@type": "Article",
          "@id": "[current-url]#article",
          "headline": "[headline]",
          "author": { "@id": "[site-url]#organization" },
          "publisher": { "@id": "[site-url]#organization" },
          "datePublished": "[date-published]",
          "about": { "@type": "Organization", "name": "[customer-name]" }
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
    "PRICING": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        {
          "@type": "WebPage",
          "@id": "[current-url]#webpage",
          "url": "[current-url]",
          "name": "[page-name]",
          "breadcrumb": { "@id": "[current-url]#breadcrumb" },
          "publisher": { "@id": "[site-url]#organization" }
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
          "breadcrumb": { "@id": "[current-url]#breadcrumb" },
          "publisher": { "@id": "[site-url]#organization" }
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
        "page-description": "Runs weekly, biweekly and monthly payroll with direct deposit."
      }
    }
  }
}
```

---

## Schema Sources

Each top-level entity of each planned route's template, tied to a section of that route or a business record.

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
      "[current-url]#product": { "fact": "solutions/payroll-processing.md" },
      "[current-url]#breadcrumb": { "section": "hero" }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** Every page carries the Organization and its page entities in one `@graph`.
2. **Machine plan:** The machine plan's `templates.<NAME>.graph` is the entity array to emit for each route bound to that template.
3. **Consistent @id:** The Organization `@id` is always `[site-url]#organization`.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity order:** Organization first, then the entities that reference it.
6. **Validation:** After filling tokens, JSON-encode values and check with the [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for all nine national template types. Two are bound to page-plan routes.
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values.
- **Unfilled tokens:** No business record holds the site URL, logo URL, social profile URLs or a price figure. `facts/trust.yaml#pricing_stance` says pricing is per employee per month and published on the pricing page, but gives no number. Fill `[site-url]`, `[logo-url]`, `[social-urls]` and `[price]` from records before build. If no social profile exists, drop `sameAs`. If no price is published, drop `offers`.
- **Rich results:** SoftwareApplication rich results also need a rating or review. No review record exists, and the B2B rule says to avoid review schema, so this page is not eligible for that rich result.
