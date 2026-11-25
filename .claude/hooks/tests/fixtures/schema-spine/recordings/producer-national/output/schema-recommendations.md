---
created: 2026-11-25
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: spine-national
business_type: B2B
business_schema_type: Organization
status: complete
---

# Schema Recommendations: spine-national

> Schema patterns defined in `subroutines/planning/national-schema-recommendation.md` (version 1.0.2).

## Overview

JSON-LD recommendations for every template type of the national scope. Every page carries the Organization entity alongside its page-specific entities in one `@graph` array, so every `@id` reference resolves on the same page.

**Business Type:** B2B (national, no ecommerce addon)
**Page Plan:** `/.spec/workspaces/schema-spine/deliverables/architecture/ia/page-plan.yaml`
**Wireframes:** `/.spec/workspaces/schema-spine/deliverables/architecture/wireframes/spine-national/`
**Business Records:** `/.spec/shared/business/business/info.md`

| Route | View template_type | Stem | Bound template |
|-------|--------------------|------|----------------|
| `/` | HOME | home | HOME |
| `/platform/` | SOLUTION | solution | SOLUTION |
| `/about/` | SECONDARY | secondary | SECONDARY-ABOUT |
| `/contact/` | SECONDARY | secondary-contact | SECONDARY-CONTACT |

---

## Self-Contained Schema Pattern

Google processes structured data page by page and cannot resolve cross-page `@id` references. Each page carries the Organization entity with the same `@id` (`[site-url]#organization`). Only property depth varies: full on HOME, compact elsewhere. `WebSite` (`[site-url]#website`) appears on HOME only, so no inner page references it.

## Token Convention

- `[site-url]` is the homepage base URL with no trailing slash: `https://spine.example.com`.
- `[page-url]` is the route's absolute URL: `[site-url]` + the route (`https://spine.example.com/platform/`).
- Both are stamped per route in the machine plan, together with the route-specific `page-name` (and `product-name`, `product-description` on `/platform/`).
- Business-wide tokens (`business-name`, `logo-url`, `linkedin-url`, `x-url`) resolve from the build facts file, sourced from `business/info.md`.

---

## Schema by Template Type

### HOME

**Schema Type:** Organization (full) + WebSite + WebPage + BreadcrumbList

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
      "sameAs": ["[linkedin-url]", "[x-url]"],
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
      "name": "[page-name]",
      "isPartOf": { "@id": "[site-url]#website" },
      "about": { "@id": "[site-url]#organization" },
      "breadcrumb": { "@id": "[page-url]#breadcrumb" }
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

No `SearchAction`: neither the page plan nor the home wireframe carries site search.

### SOLUTION

**Schema Type:** Organization (compact) + SoftwareApplication + WebPage + BreadcrumbList. SoftwareApplication because the business is B2B SaaS.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
    {
      "@type": "SoftwareApplication",
      "@id": "[page-url]#product",
      "name": "[product-name]",
      "description": "[product-description]",
      "url": "[page-url]",
      "applicationCategory": "BusinessApplication",
      "brand": { "@id": "[site-url]#organization" }
    },
    {
      "@type": "WebPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
      "mainEntity": { "@id": "[page-url]#product" },
      "breadcrumb": { "@id": "[page-url]#breadcrumb" }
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

`offers` is left out: no price record exists under the business folder. Add an `Offer` once a pricing record is filed.

### INDUSTRY

**Schema Type:** Organization (compact) + WebPage (with `about` the industry) + BreadcrumbList

```json
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
    {
      "@type": "WebPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
      "about": { "@type": "Thing", "name": "[industry-name]" },
      "breadcrumb": { "@id": "[page-url]#breadcrumb" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[page-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[parent-name]", "item": "[parent-url]" },
        { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[page-url]" }
      ]
    }
  ]
}
```

### RESOURCE

**Schema Type:** Organization (compact) + Article + WebPage + BreadcrumbList. Use `BlogPosting` instead of `Article` for date-driven blog posts. Company author is acceptable for B2B.

```json
{
  "@context": "https://schema.org",
  "@graph": [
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
    {
      "@type": "WebPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
      "breadcrumb": { "@id": "[page-url]#breadcrumb" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[page-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[parent-name]", "item": "[parent-url]" },
        { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[page-url]" }
      ]
    }
  ]
}
```

### CASE-STUDY

**Schema Type:** Organization (compact) + Article (with `about` the customer) + WebPage + BreadcrumbList

```json
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
    {
      "@type": "Article",
      "@id": "[page-url]#article",
      "headline": "[headline]",
      "author": { "@id": "[site-url]#organization" },
      "datePublished": "[date-published]",
      "about": { "@type": "Organization", "name": "[customer-name]" },
      "mainEntityOfPage": { "@id": "[page-url]#webpage" }
    },
    {
      "@type": "WebPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
      "breadcrumb": { "@id": "[page-url]#breadcrumb" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[page-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[parent-name]", "item": "[parent-url]" },
        { "@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[page-url]" }
      ]
    }
  ]
}
```

### PRICING

**Schema Type:** Organization (compact) + WebPage + BreadcrumbList. No Product schema on a pricing overview.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
    {
      "@type": "WebPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
      "about": { "@id": "[site-url]#organization" },
      "breadcrumb": { "@id": "[page-url]#breadcrumb" }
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

### SECONDARY-ABOUT

**Schema Type:** Organization (compact) + AboutPage (with `about` the Organization) + BreadcrumbList

```json
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
    {
      "@type": "AboutPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
      "about": { "@id": "[site-url]#organization" },
      "breadcrumb": { "@id": "[page-url]#breadcrumb" }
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

### SECONDARY-CONTACT

**Schema Type:** Organization (compact, with the HOME `contactPoint` mirrored) + ContactPage + BreadcrumbList

```json
{
  "@context": "https://schema.org",
  "@graph": [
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
      "name": "[page-name]",
      "about": { "@id": "[site-url]#organization" },
      "breadcrumb": { "@id": "[page-url]#breadcrumb" }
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

### SECONDARY-OTHER

**Schema Type:** Organization (compact) + WebPage + BreadcrumbList (legal, careers and similar pages)

```json
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]" },
    {
      "@type": "WebPage",
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "name": "[page-name]",
      "breadcrumb": { "@id": "[page-url]#breadcrumb" }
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

## Machine Plan

The block below is the only machine-read region of this document. Each route's `tokens` map carries the resolved `site-url` and `page-url`.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "national-schema-recommendation@1.0.2",
  "tokens": [
    "site-url",
    "page-url",
    "page-name",
    "business-name",
    "logo-url",
    "linkedin-url",
    "x-url",
    "product-name",
    "product-description",
    "industry-name",
    "parent-name",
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
          "sameAs": ["[linkedin-url]", "[x-url]"],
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
          "name": "[page-name]",
          "isPartOf": { "@id": "[site-url]#website" },
          "about": { "@id": "[site-url]#organization" },
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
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
          "name": "[product-name]",
          "description": "[product-description]",
          "url": "[page-url]",
          "applicationCategory": "BusinessApplication",
          "brand": { "@id": "[site-url]#organization" }
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "mainEntity": { "@id": "[page-url]#product" },
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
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
          "name": "[page-name]",
          "about": { "@type": "Thing", "name": "[industry-name]" },
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[parent-name]", "item": "[parent-url]" },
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
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[parent-name]", "item": "[parent-url]" },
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
          "datePublished": "[date-published]",
          "about": { "@type": "Organization", "name": "[customer-name]" },
          "mainEntityOfPage": { "@id": "[page-url]#webpage" }
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[page-url]#breadcrumb",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
            { "@type": "ListItem", "position": 2, "name": "[parent-name]", "item": "[parent-url]" },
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
          "name": "[page-name]",
          "about": { "@id": "[site-url]#organization" },
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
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
          "name": "[page-name]",
          "about": { "@id": "[site-url]#organization" },
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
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
          "name": "[page-name]",
          "about": { "@id": "[site-url]#organization" },
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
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
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "name": "[page-name]",
          "breadcrumb": { "@id": "[page-url]#breadcrumb" }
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
    "/platform/": {
      "template": "SOLUTION",
      "tokens": {
        "site-url": "https://spine.example.com",
        "page-url": "https://spine.example.com/platform/",
        "page-name": "Platform",
        "product-name": "Inventory Management Platform",
        "product-description": "Spine Cloud Systems builds a cloud inventory management platform for mid-market distributors."
      }
    },
    "/about/": {
      "template": "SECONDARY-ABOUT",
      "tokens": {
        "site-url": "https://spine.example.com",
        "page-url": "https://spine.example.com/about/",
        "page-name": "About"
      }
    },
    "/contact/": {
      "template": "SECONDARY-CONTACT",
      "tokens": {
        "site-url": "https://spine.example.com",
        "page-url": "https://spine.example.com/contact/",
        "page-name": "Contact"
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
      "[page-url]#webpage": { "section": "hero" },
      "[page-url]#breadcrumb": { "section": "hero" }
    },
    "/platform/": {
      "[site-url]#organization": { "fact": "business/info.md" },
      "[page-url]#product": { "section": "feature-grid" },
      "[page-url]#webpage": { "section": "hero" },
      "[page-url]#breadcrumb": { "section": "hero" }
    },
    "/about/": {
      "[site-url]#organization": { "fact": "business/info.md" },
      "[page-url]#webpage": { "section": "company-story" },
      "[page-url]#breadcrumb": { "section": "company-story" }
    },
    "/contact/": {
      "[site-url]#organization": { "fact": "business/info.md" },
      "[page-url]#webpage": { "section": "contact-details" },
      "[page-url]#breadcrumb": { "section": "contact-form" }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** each page emits one `@graph` with the Organization first, then the entities that reference it.
2. **Consistent @id:** the Organization `@id` is always `[site-url]#organization`. Never vary it per page.
3. **No LocalBusiness:** national scope uses `Organization` as the root entity. The business address is not marked up as a local entity.
4. **No FAQPage:** FAQ rich results stopped 2026-05.
5. **No Review or AggregateRating:** avoided for B2B.
6. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
7. **Validation:** after token substitution, JSON-encode values and validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** schema recommendations for 9 national template types, 4 routes bound
- **Next Skill:** dev-build-astro
- **Related:** `meta-mapping.md` for title, description and H1 values
- **Notes:** SoftwareApplication carries no `offers` until a price record exists. No `SearchAction` until site search exists.
