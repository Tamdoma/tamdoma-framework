---
created: 2026-10-08
skill: test-audit-technical-seo
mode: planning
version: 2.1.0
project: spine-national
business_type: B2B
business_scope: NATIONAL
status: complete
---

# Schema Recommendations: spine-national

> Schema patterns follow `subroutines/planning/national-schema-recommendation.md` (v1.0.1).

## Overview

JSON-LD recommendations for each national template type. National sites use `Organization` (not LocalBusiness) as the root entity. Every page carries the Organization entity, a WebPage (or subtype), a BreadcrumbList, and its page-specific schema in one `@graph` array, so every `@id` reference resolves on the same page.

**Business:** Spine Cloud Systems
**Business Type:** B2B (SaaS, so SOLUTION pages use `SoftwareApplication`)
**IA Source:** /.spec/workspaces/schema-spine/deliverables/architecture/spine-national-ia/ia.md

---

## Self-Contained Schema Pattern

Google processes structured data page by page and cannot resolve cross-page `@id` references. Each page includes the Organization entity next to its page-specific schema. The `@id` stays `[site-url]#organization` on every page. Only the property depth changes: full on HOME, compact elsewhere.

## Tokens

| Token | Meaning | Value source |
|-------|---------|--------------|
| `[site-url]` | Homepage URL with trailing slash (`[Home_URL]`) | Stamped per route in the machine plan as `https://spine.example.com/` (from the IA) |
| `[current-url]` | Absolute URL of the page being rendered (`[Current_URL]`) | Stamped per route in the machine plan |

Other bracket values in the examples (`[Logo_URL]`, `[Social_URL_1]`, `[Price]`, and similar) are business facts that the IA does not provide. They must come from the build facts file. Never ship them as literal placeholders.

## Reference ID Convention

| ID Pattern | Entity Type | Defined On |
|------------|-------------|------------|
| `[site-url]#organization` | Organization | Every page (full on HOME, compact elsewhere) |
| `[site-url]#website` | WebSite | HOME only |
| `[current-url]#webpage` | WebPage or subtype | All pages |
| `[current-url]#breadcrumb` | BreadcrumbList | All pages |
| `[current-url]#product` | SoftwareApplication | SOLUTION pages |
| `[current-url]#article` | Article or BlogPosting | RESOURCE and CASE-STUDY pages |
| `[current-url]#faq` | FAQPage | Only pages with a visible FAQ section |

## Page Type to Schema Mapping

| Template | Routes in IA | Graph |
|----------|--------------|-------|
| HOME | `/` | Organization (full), WebSite, WebPage, BreadcrumbList |
| SOLUTION | `/platform/` | Organization (compact), SoftwareApplication, WebPage, BreadcrumbList |
| INDUSTRY | none | Organization (compact), WebPage, BreadcrumbList, FAQPage if an FAQ section exists |
| RESOURCE | none | Organization (compact), Article or BlogPosting, WebPage, BreadcrumbList |
| CASE-STUDY | none | Organization (compact), Article, WebPage, BreadcrumbList |
| PRICING | none | Organization (compact), WebPage, BreadcrumbList, FAQPage if a pricing FAQ exists. No Product schema |
| SECONDARY-ABOUT | `/about/` | Organization (compact), AboutPage, BreadcrumbList |
| SECONDARY-CONTACT | `/contact/` | Organization (compact, with contactPoint), ContactPage, BreadcrumbList |
| SECONDARY-OTHER | none | Organization (compact), WebPage, BreadcrumbList |

No LocalBusiness types are used. No Review or AggregateRating schema is recommended (B2B rule).

---

## Schema by Template Type

### HOME Template

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "Spine Cloud Systems",
      "url": "[site-url]",
      "logo": {
        "@type": "ImageObject",
        "url": "[Logo_URL]"
      },
      "sameAs": ["[Social_URL_1]", "[Social_URL_2]"],
      "contactPoint": {
        "@type": "ContactPoint",
        "contactType": "customer service",
        "availableLanguage": "English"
      }
    },
    {
      "@type": "WebSite",
      "@id": "[site-url]#website",
      "name": "Spine Cloud Systems",
      "url": "[site-url]"
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]"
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

Add `potentialAction` (SearchAction) to WebSite only if the site ships a search feature. The IA defines none.

---

### SOLUTION Template

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "Spine Cloud Systems",
      "url": "[site-url]"
    },
    {
      "@type": "SoftwareApplication",
      "@id": "[current-url]#product",
      "name": "[Solution Name]",
      "description": "[Solution description]",
      "applicationCategory": "BusinessApplication",
      "operatingSystem": "Web",
      "publisher": { "@id": "[site-url]#organization" },
      "offers": {
        "@type": "Offer",
        "price": "[Price]",
        "priceCurrency": "[Currency]"
      }
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]"
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[Current Page]", "item": "[current-url]" }
      ]
    }
  ]
}
```

`publisher` links the software to the Organization. The subroutine names `brand`, but `brand` is not a schema.org property of `SoftwareApplication`, so `publisher` carries that link. `applicationCategory` and `operatingSystem` are recommended, not required.

---

### INDUSTRY Template

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "Spine Cloud Systems",
      "url": "[site-url]"
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "about": { "@type": "Thing", "name": "[Industry Name]" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[Parent Section]", "item": "[Parent_URL]" },
        { "@type": "ListItem", "position": 3, "name": "[Current Page]", "item": "[current-url]" }
      ]
    }
  ]
}
```

If the page has a visible FAQ section, add an `FAQPage` node with `@id` `[current-url]#faq` and `mainEntity` Questions that match the on-page text.

---

### RESOURCE Template

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "Spine Cloud Systems",
      "url": "[site-url]"
    },
    {
      "@type": "Article",
      "@id": "[current-url]#article",
      "headline": "[Headline]",
      "author": { "@id": "[site-url]#organization" },
      "publisher": { "@id": "[site-url]#organization" },
      "datePublished": "[YYYY-MM-DD]",
      "dateModified": "[YYYY-MM-DD]"
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]"
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[Parent Section]", "item": "[Parent_URL]" },
        { "@type": "ListItem", "position": 3, "name": "[Current Page]", "item": "[current-url]" }
      ]
    }
  ]
}
```

Use `Article` for pillar and evergreen guides (requires `dateModified`). Use `BlogPosting` for date-driven posts (requires `publisher`). Company authors are acceptable for B2B.

---

### CASE-STUDY Template

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "Spine Cloud Systems",
      "url": "[site-url]"
    },
    {
      "@type": "Article",
      "@id": "[current-url]#article",
      "headline": "[Customer] Case Study",
      "author": { "@id": "[site-url]#organization" },
      "datePublished": "[YYYY-MM-DD]",
      "about": { "@type": "Organization", "name": "[Customer]" }
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]"
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[Parent Section]", "item": "[Parent_URL]" },
        { "@type": "ListItem", "position": 3, "name": "[Current Page]", "item": "[current-url]" }
      ]
    }
  ]
}
```

---

### PRICING Template

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "Spine Cloud Systems",
      "url": "[site-url]"
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]"
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "Pricing", "item": "[current-url]" }
      ]
    }
  ]
}
```

Do not add Product schema to a pricing overview. Add `FAQPage` (`[current-url]#faq`) only if a pricing FAQ is on the page.

---

### SECONDARY-ABOUT Template

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "Spine Cloud Systems",
      "url": "[site-url]"
    },
    {
      "@type": "AboutPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "about": { "@id": "[site-url]#organization" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "About", "item": "[current-url]" }
      ]
    }
  ]
}
```

---

### SECONDARY-CONTACT Template

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "Spine Cloud Systems",
      "url": "[site-url]",
      "contactPoint": {
        "@type": "ContactPoint",
        "contactType": "customer service",
        "availableLanguage": "English"
      }
    },
    {
      "@type": "ContactPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "about": { "@id": "[site-url]#organization" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "Contact", "item": "[current-url]" }
      ]
    }
  ]
}
```

The `contactPoint` mirror sits on the Organization node. `contactPoint` is not a schema.org property of `ContactPage`, so the page links to the Organization through `about`.

---

### SECONDARY-OTHER Template

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "[site-url]#organization",
      "name": "Spine Cloud Systems",
      "url": "[site-url]"
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]"
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[Current Page]", "item": "[current-url]" }
      ]
    }
  ]
}
```

---

## Implementation Notes

1. **Self-contained pages:** Every page ships one `@graph` with the Organization and all page entities.
2. **Consistent @id:** Organization is always `[site-url]#organization`. Never change it per page.
3. **Placement:** One `<script type="application/ld+json">` in `<head>`.
4. **Entity ordering:** Organization first, then the entities that reference it.
5. **Compact vs full:** Only HOME carries `logo`, `sameAs`, and `contactPoint` on the Organization. CONTACT also carries `contactPoint`. Other pages carry `name` and `url`.
6. **Encoding:** JSON-encode every substituted value and escape `</script>` as `<\/script>`.
7. **Validation:** Test built pages with the [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

## Handoff Notes

- **Deliverable:** Schema recommendations for 9 national template types. 4 are bound to IA routes.
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title and description values.
- **Facts needed at build:** logo URL, social profile URLs, and SoftwareApplication offer price and currency. None are in the IA. If the platform has no public price, the facts owner must decide how `offers` is filled, because the plan requires it.

## Machine Plan

This block is the only machine-read region of this document.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "national-schema-recommendation@1.0.1",
  "tokens": ["site-url", "current-url"],
  "templates": {
    "HOME": {
      "@type": ["Organization", "WebSite", "WebPage", "BreadcrumbList"],
      "ids": {
        "organization": "[site-url]#organization",
        "website": "[site-url]#website",
        "webpage": "[current-url]#webpage",
        "breadcrumb": "[current-url]#breadcrumb"
      },
      "required_entities": ["Organization", "WebSite", "WebPage", "BreadcrumbList"],
      "required_properties": {
        "Organization": ["name", "url", "logo", "sameAs", "contactPoint"],
        "WebSite": ["name", "url"],
        "WebPage": ["url"],
        "BreadcrumbList": ["itemListElement"]
      },
      "required_relationships": []
    },
    "SOLUTION": {
      "@type": ["Organization", "SoftwareApplication", "WebPage", "BreadcrumbList"],
      "ids": {
        "organization": "[site-url]#organization",
        "product": "[current-url]#product",
        "webpage": "[current-url]#webpage",
        "breadcrumb": "[current-url]#breadcrumb"
      },
      "required_entities": ["Organization", "SoftwareApplication", "WebPage", "BreadcrumbList"],
      "required_properties": {
        "Organization": ["name", "url"],
        "SoftwareApplication": ["name", "description", "offers", "publisher"],
        "WebPage": ["url"],
        "BreadcrumbList": ["itemListElement"]
      },
      "required_relationships": [
        {"from": "product", "via": "publisher", "to": "organization"}
      ]
    },
    "INDUSTRY": {
      "@type": ["Organization", "WebPage", "BreadcrumbList"],
      "ids": {
        "organization": "[site-url]#organization",
        "webpage": "[current-url]#webpage",
        "breadcrumb": "[current-url]#breadcrumb"
      },
      "required_entities": ["Organization", "WebPage", "BreadcrumbList"],
      "required_properties": {
        "Organization": ["name", "url"],
        "WebPage": ["url"],
        "BreadcrumbList": ["itemListElement"]
      },
      "required_relationships": []
    },
    "RESOURCE": {
      "@type": ["Organization", "Article", "BlogPosting", "WebPage", "BreadcrumbList"],
      "ids": {
        "organization": "[site-url]#organization",
        "article": "[current-url]#article",
        "webpage": "[current-url]#webpage",
        "breadcrumb": "[current-url]#breadcrumb"
      },
      "required_entities": ["Organization", "WebPage", "BreadcrumbList"],
      "required_properties": {
        "Organization": ["name", "url"],
        "Article": ["headline", "author", "datePublished", "dateModified"],
        "BlogPosting": ["headline", "author", "publisher", "datePublished"],
        "WebPage": ["url"],
        "BreadcrumbList": ["itemListElement"]
      },
      "required_relationships": []
    },
    "CASE-STUDY": {
      "@type": ["Organization", "Article", "WebPage", "BreadcrumbList"],
      "ids": {
        "organization": "[site-url]#organization",
        "article": "[current-url]#article",
        "webpage": "[current-url]#webpage",
        "breadcrumb": "[current-url]#breadcrumb"
      },
      "required_entities": ["Organization", "Article", "WebPage", "BreadcrumbList"],
      "required_properties": {
        "Organization": ["name", "url"],
        "Article": ["headline", "author", "datePublished", "about"],
        "WebPage": ["url"],
        "BreadcrumbList": ["itemListElement"]
      },
      "required_relationships": []
    },
    "PRICING": {
      "@type": ["Organization", "WebPage", "BreadcrumbList"],
      "ids": {
        "organization": "[site-url]#organization",
        "webpage": "[current-url]#webpage",
        "breadcrumb": "[current-url]#breadcrumb"
      },
      "required_entities": ["Organization", "WebPage", "BreadcrumbList"],
      "required_properties": {
        "Organization": ["name", "url"],
        "WebPage": ["url"],
        "BreadcrumbList": ["itemListElement"]
      },
      "required_relationships": []
    },
    "SECONDARY-ABOUT": {
      "@type": ["Organization", "AboutPage", "BreadcrumbList"],
      "ids": {
        "organization": "[site-url]#organization",
        "webpage": "[current-url]#webpage",
        "breadcrumb": "[current-url]#breadcrumb"
      },
      "required_entities": ["Organization", "AboutPage", "BreadcrumbList"],
      "required_properties": {
        "Organization": ["name", "url"],
        "AboutPage": ["url", "about"],
        "BreadcrumbList": ["itemListElement"]
      },
      "required_relationships": [
        {"from": "webpage", "via": "about", "to": "organization"}
      ]
    },
    "SECONDARY-CONTACT": {
      "@type": ["Organization", "ContactPage", "BreadcrumbList"],
      "ids": {
        "organization": "[site-url]#organization",
        "webpage": "[current-url]#webpage",
        "breadcrumb": "[current-url]#breadcrumb"
      },
      "required_entities": ["Organization", "ContactPage", "BreadcrumbList"],
      "required_properties": {
        "Organization": ["name", "url", "contactPoint"],
        "ContactPage": ["url", "about"],
        "BreadcrumbList": ["itemListElement"]
      },
      "required_relationships": [
        {"from": "webpage", "via": "about", "to": "organization"}
      ]
    },
    "SECONDARY-OTHER": {
      "@type": ["Organization", "WebPage", "BreadcrumbList"],
      "ids": {
        "organization": "[site-url]#organization",
        "webpage": "[current-url]#webpage",
        "breadcrumb": "[current-url]#breadcrumb"
      },
      "required_entities": ["Organization", "WebPage", "BreadcrumbList"],
      "required_properties": {
        "Organization": ["name", "url"],
        "WebPage": ["url"],
        "BreadcrumbList": ["itemListElement"]
      },
      "required_relationships": []
    }
  },
  "routes": {
    "/": {"template": "HOME", "tokens": {"site-url": "https://spine.example.com/", "current-url": "https://spine.example.com/"}},
    "/platform/": {"template": "SOLUTION", "tokens": {"site-url": "https://spine.example.com/", "current-url": "https://spine.example.com/platform/"}},
    "/about/": {"template": "SECONDARY-ABOUT", "tokens": {"site-url": "https://spine.example.com/", "current-url": "https://spine.example.com/about/"}},
    "/contact/": {"template": "SECONDARY-CONTACT", "tokens": {"site-url": "https://spine.example.com/", "current-url": "https://spine.example.com/contact/"}}
  }
}
```
