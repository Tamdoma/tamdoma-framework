---
created: 2026-10-08
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: spine-national
business_type: B2B
business_schema_type: Organization
status: complete
---

# Schema Recommendations: spine-national

> Schema patterns defined in `subroutines/planning/national-schema-recommendation.md` (v1.0.2). National scope: Organization is the root entity. No LocalBusiness types are used.

## Overview

This document provides JSON-LD structured data recommendations for each national template type. Every page includes the Organization entity alongside page-specific schemas in a single `@graph` array, so every `@id` reference resolves on the same page.

**Business Name:** Spine Cloud Systems
**Business Type:** B2B (SaaS, cloud inventory platform for mid-market distributors)
**Site URL:** https://spine.example.com/
**IA Source:** `/.spec/workspaces/schema-spine/deliverables/architecture/spine-national-ia/ia.md`

---

## Self-Contained Schema Pattern

Google processes structured data page-by-page and cannot resolve cross-page `@id` references. Each page carries the Organization entity with the same `@id` (`[site-url]#organization`). The homepage carries the full Organization (`logo`, `sameAs`, `contactPoint`). Inner pages carry the compact Organization (`name`, `url`).

## Reference ID Convention

| ID Pattern | Entity Type | Defined On |
|------------|-------------|------------|
| `[site-url]#organization` | Organization | Every page |
| `[site-url]#website` | WebSite | HOME only |
| `[page-url]#webpage` | WebPage / AboutPage / ContactPage | Every page |
| `[page-url]#breadcrumb` | BreadcrumbList | Every page |
| `[page-url]#product` | SoftwareApplication | SOLUTION pages |
| `[page-url]#article` | Article | RESOURCE and CASE-STUDY pages |
| `[page-url]#faq` | FAQPage | Only pages with an FAQ section (none in this IA) |

`[site-url]` is the homepage base URL with trailing slash (`https://spine.example.com/`). `[page-url]` is the absolute URL of the current page.

---

## Route Inventory

| Route | IA Template | Plan Template | Entities in `@graph` |
|-------|-------------|---------------|----------------------|
| / | HOME | HOME | Organization (full), WebSite, WebPage, BreadcrumbList |
| /platform/ | SOLUTION | SOLUTION | Organization (compact), SoftwareApplication, WebPage, BreadcrumbList |
| /about/ | ABOUT | SECONDARY-ABOUT | Organization (compact), AboutPage, BreadcrumbList |
| /contact/ | CONTACT | SECONDARY-CONTACT | Organization (compact + contactPoint), ContactPage, BreadcrumbList |

---

## Schema by Template Type

### HOME Template

**Schema Type:** Organization (full) + WebSite + WebPage + BreadcrumbList. No `SearchAction`: the IA declares no site search.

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
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "isPartOf": { "@id": "[site-url]#website" },
      "about": { "@id": "[site-url]#organization" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[page-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" }
      ]
    }
  ]
}
```

---

### SOLUTION Template

**Schema Type:** Organization (compact) + SoftwareApplication + WebPage + BreadcrumbList. B2B SaaS uses SoftwareApplication, not Product. SoftwareApplication is a CreativeWork, so the Organization link uses `publisher` (the `brand` property applies only when Product is used). No review or AggregateRating schema for B2B.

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
      "@type": "SoftwareApplication",
      "@id": "[page-url]#product",
      "name": "[solution-name]",
      "description": "[solution-description]",
      "applicationCategory": "BusinessApplication",
      "url": "[page-url]",
      "publisher": { "@id": "[site-url]#organization" },
      "offers": {
        "@type": "Offer",
        "price": "[offer-price]",
        "priceCurrency": "[price-currency]",
        "url": "[page-url]"
      }
    },
    {
      "@type": "WebPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "mainEntity": { "@id": "[page-url]#product" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[page-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
      ]
    }
  ]
}
```

---

### SECONDARY Templates

**About Page (SECONDARY-ABOUT):** Organization (compact) + AboutPage + BreadcrumbList. AboutPage `about` references the Organization defined on the same page.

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
      "@type": "AboutPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "about": { "@id": "[site-url]#organization" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[page-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
      ]
    }
  ]
}
```

**Contact Page (SECONDARY-CONTACT):** Organization (compact, mirroring `contactPoint`) + ContactPage + BreadcrumbList.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "[business-name]",
      "url": "[site-url]",
      "contactPoint": {
        "@type": "ContactPoint",
        "contactType": "customer service",
        "availableLanguage": "English"
      }
    },
    {
      "@type": "ContactPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "about": { "@id": "[site-url]#organization" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[page-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
      ]
    }
  ]
}
```

**Other Secondary Pages (SECONDARY-OTHER):** Organization (compact) + WebPage + BreadcrumbList. Not used by this IA. Graph in the machine plan.

---

### Templates Not Used by This IA

The machine plan declares these so later IA additions bind without a new producer run. The authoritative graphs are in the machine plan below.

| Template | Entities | Notes |
|----------|----------|-------|
| INDUSTRY | Organization (compact), WebPage (`about` the industry), BreadcrumbList (3 levels) | Add FAQPage (`[page-url]#faq`) only when the page has an FAQ section. |
| RESOURCE | Organization (compact), Article, WebPage, BreadcrumbList (3 levels) | Article for evergreen pillar guides. Use BlogPosting for date-driven blog spokes. Company author is acceptable for B2B. |
| CASE-STUDY | Organization (compact), Article (`about` the customer), WebPage, BreadcrumbList (3 levels) | |
| PRICING | Organization (compact), WebPage, BreadcrumbList | No Product schema on pricing overview pages. Add FAQPage only when a pricing FAQ exists. |
| SECONDARY-OTHER | Organization (compact), WebPage, BreadcrumbList | Legal, careers, and similar pages. |

Nested templates (INDUSTRY, RESOURCE, CASE-STUDY) use a 3-level breadcrumb with `[parent-section]` and `[parent-url]`. Top-level templates use a 2-level breadcrumb.

---

## Implementation Notes

1. **Self-contained pages:** Every page emits one `<script type="application/ld+json">` with one `@graph` holding the Organization and the page-specific entities.
2. **Machine plan:** The `## Machine Plan` block is the only machine-read region. `templates.<NAME>.graph` is the entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The Organization `@id` is always `https://spine.example.com/#organization`.
4. **Entity ordering:** Organization first, then referencing entities.
5. **FAQPage:** Not recommended on any current route. No page in the IA declares an FAQ section.
6. **Validation:** After token substitution, JSON-encode values and validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results), and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 9 national template types, 4 routes bound.
- **Next Skill:** dev-build-astro (via dev-assemble-batch)
- **Related:** See `meta-mapping.md` for title and description values and `content-cluster-map.md` for cluster status.
- **Route tokens stamped by the producer:** `site-url`, `page-url`, and `business-name` on every route. `page-name` on inner routes. `solution-name` and `solution-description` on `/platform/` (from IA).
- **Tokens the facts file must supply:** `logo-url` and `social-urls` for `/`. `offer-price` and `price-currency` for `/platform/`. These values are not in the IA and were not invented. Without them the post-build gate reports `SCHEMA_RESIDUAL_TOKEN`.

---

## Machine Plan

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "national-schema-recommendation@1.0.2",
  "tokens": [
    "site-url",
    "page-url",
    "business-name",
    "page-name",
    "logo-url",
    "social-urls",
    "solution-name",
    "solution-description",
    "offer-price",
    "price-currency",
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
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "isPartOf": { "@id": "[site-url]#website" },
          "about": { "@id": "[site-url]#organization" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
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
          "@type": "SoftwareApplication",
          "@id": "[page-url]#product",
          "name": "[solution-name]",
          "description": "[solution-description]",
          "applicationCategory": "BusinessApplication",
          "url": "[page-url]",
          "publisher": { "@id": "[site-url]#organization" },
          "offers": { "@type": "Offer", "price": "[offer-price]", "priceCurrency": "[price-currency]", "url": "[page-url]" }
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "mainEntity": { "@id": "[page-url]#product" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
          ]
        }
      ]
    },
    "INDUSTRY": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "about": { "@type": "Thing", "name": "[industry-name]" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[parent-section]", "item": "[parent-url]" },
            { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[page-url]" }
          ]
        }
      ]
    },
    "RESOURCE": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        {
          "@type": "Article",
          "@id": "[page-url]#article",
          "headline": "[headline]",
          "author": { "@id": "[site-url]#organization" },
          "publisher": { "@id": "[site-url]#organization" },
          "datePublished": "[date-published]",
          "dateModified": "[date-modified]",
          "mainEntityOfPage": { "@id": "[page-url]#webpage" }
        },
        { "@type": "WebPage", "@id": "[page-url]#webpage", "url": "[page-url]" },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[parent-section]", "item": "[parent-url]" },
            { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[page-url]" }
          ]
        }
      ]
    },
    "CASE-STUDY": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        {
          "@type": "Article",
          "@id": "[page-url]#article",
          "headline": "[headline]",
          "author": { "@id": "[site-url]#organization" },
          "publisher": { "@id": "[site-url]#organization" },
          "datePublished": "[date-published]",
          "about": { "@type": "Organization", "name": "[customer-name]" },
          "mainEntityOfPage": { "@id": "[page-url]#webpage" }
        },
        { "@type": "WebPage", "@id": "[page-url]#webpage", "url": "[page-url]" },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[parent-section]", "item": "[parent-url]" },
            { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[page-url]" }
          ]
        }
      ]
    },
    "PRICING": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "about": { "@id": "[site-url]#organization" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
          ]
        }
      ]
    },
    "SECONDARY-ABOUT": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        {
          "@type": "AboutPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "about": { "@id": "[site-url]#organization" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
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
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "about": { "@id": "[site-url]#organization" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
          ]
        }
      ]
    },
    "SECONDARY-OTHER": {
      "graph": [
        { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
        { "@type": "WebPage", "@id": "[page-url]#webpage", "url": "[page-url]" },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]" }
          ]
        }
      ]
    }
  },
  "routes": {
    "/": {
      "template": "HOME",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/",
        "business-name": "Spine Cloud Systems"
      }
    },
    "/platform/": {
      "template": "SOLUTION",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/platform/",
        "business-name": "Spine Cloud Systems",
        "page-name": "Platform",
        "solution-name": "Inventory Management Platform",
        "solution-description": "Cloud inventory platform for mid-market distributors."
      }
    },
    "/about/": {
      "template": "SECONDARY-ABOUT",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/about/",
        "business-name": "Spine Cloud Systems",
        "page-name": "About"
      }
    },
    "/contact/": {
      "template": "SECONDARY-CONTACT",
      "tokens": {
        "site-url": "https://spine.example.com/",
        "page-url": "https://spine.example.com/contact/",
        "business-name": "Spine Cloud Systems",
        "page-name": "Contact"
      }
    }
  }
}
```
