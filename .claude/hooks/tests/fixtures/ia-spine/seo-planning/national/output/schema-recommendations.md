---
created: 2026-11-17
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

JSON-LD recommendations for every national template type. Every page carries the Organization entity alongside its page-specific entities in one `@graph` array, so every `@id` reference resolves on the same page.

**Business:** Ledgerline Payroll, payroll and HR software for small employers (`business/info.md`)
**Business Type:** B2B (`facts/market.yaml#business_model`), so SOLUTION pages use SoftwareApplication
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/national/

| Route | Template Type | Entities |
|-------|---------------|----------|
| / | HOME | Organization (full), WebSite, WebPage, BreadcrumbList |
| /solutions/payroll-processing | SOLUTION | Organization (compact), SoftwareApplication, WebPage, BreadcrumbList |

---

## Self-Contained Schema Pattern

Google reads structured data page by page and cannot resolve an `@id` that points to another page. Each page therefore defines the Organization itself. The `@id` stays `[site-url]#organization` on every page. Only the depth changes: full on HOME, compact (name, url) elsewhere. National scope uses Organization, never LocalBusiness.

---

## Schema by Template Type

### HOME Template (route `/`)

**Schema Type:** Organization (full) + WebSite + WebPage + BreadcrumbList in `@graph`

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

- On HOME the current URL is the site URL, so the page ids use `[site-url]`.
- No SearchAction: neither wireframe has a site search section. Add `potentialAction` to WebSite only when site search ships.

### SOLUTION Template (route `/solutions/payroll-processing`)

**Schema Type:** Organization (compact) + SoftwareApplication + WebPage + BreadcrumbList in `@graph`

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
      "@id": "[current-url]#product",
      "name": "[solution-name]",
      "description": "[solution-description]",
      "brand": { "@id": "[site-url]#organization" },
      "offers": { "@type": "Offer", "price": "[base-price]", "priceCurrency": "USD" }
    },
    {
      "@type": "WebPage",
      "@id": "[current-url]#webpage",
      "url": "[current-url]",
      "mainEntity": { "@id": "[current-url]#product" },
      "breadcrumb": { "@id": "[current-url]#breadcrumb" }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "[current-url]#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]" },
        { "@type": "ListItem", "position": 2, "name": "[solution-name]", "item": "[current-url]" }
      ]
    }
  ]
}
```

- SoftwareApplication, not Product: Ledgerline sells payroll software to employers (B2B).
- No AggregateRating or Review: B2B review markup is avoided.
- The breadcrumb has two levels because the page plan has no `/solutions` page. A middle level would link to a page that does not exist.

### Other National Template Types

No planned route uses these yet. Their graphs live in the machine plan below so a later route binds without a new design pass.

| Template | Primary Schema | Entities |
|----------|---------------|----------|
| INDUSTRY | WebPage | Organization (compact), WebPage with `about` naming the industry, BreadcrumbList |
| RESOURCE | Article | Organization (compact), Article with company author and publisher, WebPage, BreadcrumbList |
| CASE-STUDY | Article | Organization (compact), Article with `about` naming the customer, WebPage, BreadcrumbList |
| PRICING | WebPage | Organization (compact), WebPage, BreadcrumbList. No Product schema. |
| SECONDARY-ABOUT | AboutPage | Organization (compact), AboutPage about the Organization, BreadcrumbList |
| SECONDARY-CONTACT | ContactPage | Organization (compact) with `contactPoint`, ContactPage, BreadcrumbList |
| SECONDARY-OTHER | WebPage | Organization (compact), WebPage, BreadcrumbList |

FAQPage is not used on any template. FAQ rich results stopped in 2026-05.

---

## Machine Plan

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "national-schema-recommendation@1.0.2",
  "tokens": ["site-url", "current-url", "business-name", "logo-url", "social-urls", "solution-name", "solution-description", "base-price", "page-name", "industry-name", "headline", "date-published", "date-modified", "customer-name"],
  "templates": {
    "HOME": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]", "logo": {"@type": "ImageObject", "url": "[logo-url]"}, "sameAs": ["[social-urls]"], "contactPoint": {"@type": "ContactPoint", "contactType": "customer service", "availableLanguage": "English"}},
        {"@type": "WebSite", "@id": "[site-url]#website", "url": "[site-url]", "name": "[business-name]", "publisher": {"@id": "[site-url]#organization"}},
        {"@type": "WebPage", "@id": "[site-url]#webpage", "url": "[site-url]", "isPartOf": {"@id": "[site-url]#website"}, "about": {"@id": "[site-url]#organization"}, "breadcrumb": {"@id": "[site-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[site-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}]}
      ]
    },
    "SOLUTION": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "SoftwareApplication", "@id": "[current-url]#product", "name": "[solution-name]", "description": "[solution-description]", "brand": {"@id": "[site-url]#organization"}, "offers": {"@type": "Offer", "price": "[base-price]", "priceCurrency": "USD"}},
        {"@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": {"@id": "[current-url]#product"}, "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[solution-name]", "item": "[current-url]"}]}
      ]
    },
    "INDUSTRY": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "about": {"@type": "Thing", "name": "[industry-name]"}, "publisher": {"@id": "[site-url]#organization"}, "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]"}]}
      ]
    },
    "RESOURCE": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "Article", "@id": "[current-url]#article", "headline": "[headline]", "author": {"@id": "[site-url]#organization"}, "publisher": {"@id": "[site-url]#organization"}, "datePublished": "[date-published]", "dateModified": "[date-modified]", "mainEntityOfPage": {"@id": "[current-url]#webpage"}},
        {"@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]"}]}
      ]
    },
    "CASE-STUDY": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "Article", "@id": "[current-url]#article", "headline": "[headline]", "author": {"@id": "[site-url]#organization"}, "publisher": {"@id": "[site-url]#organization"}, "datePublished": "[date-published]", "about": {"@type": "Organization", "name": "[customer-name]"}, "mainEntityOfPage": {"@id": "[current-url]#webpage"}},
        {"@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]"}]}
      ]
    },
    "PRICING": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "about": {"@id": "[site-url]#organization"}, "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]"}]}
      ]
    },
    "SECONDARY-ABOUT": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "AboutPage", "@id": "[current-url]#webpage", "url": "[current-url]", "about": {"@id": "[site-url]#organization"}, "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]"}]}
      ]
    },
    "SECONDARY-CONTACT": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]", "contactPoint": {"@type": "ContactPoint", "contactType": "customer service", "availableLanguage": "English"}},
        {"@type": "ContactPage", "@id": "[current-url]#webpage", "url": "[current-url]", "mainEntity": {"@id": "[site-url]#organization"}, "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]"}]}
      ]
    },
    "SECONDARY-OTHER": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "WebPage", "@id": "[current-url]#webpage", "url": "[current-url]", "breadcrumb": {"@id": "[current-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[current-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[current-url]"}]}
      ]
    }
  },
  "routes": {
    "/": {"template": "HOME", "tokens": {"business-name": "Ledgerline Payroll"}},
    "/solutions/payroll-processing": {"template": "SOLUTION", "tokens": {"business-name": "Ledgerline Payroll", "solution-name": "Payroll Processing", "solution-description": "Runs weekly, biweekly and monthly payroll with direct deposit."}}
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
      "[site-url]#webpage": { "section": "hero" },
      "[site-url]#breadcrumb": { "section": "hero" }
    },
    "/solutions/payroll-processing": {
      "[site-url]#organization": { "fact": "business/info.md" },
      "[current-url]#product": { "fact": "solutions/payroll-processing.md" },
      "[current-url]#webpage": { "section": "hero" },
      "[current-url]#breadcrumb": { "section": "hero" }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** Every page emits its whole template graph in one `<script type="application/ld+json">` with `@context` and `@graph`.
2. **Machine plan:** `templates.<NAME>.graph` is the entity array the build emits for routes bound to that template.
3. **Consistent @id:** The Organization `@id` is always `[site-url]#organization`.
4. **Placement:** JSON-LD within `<head>`, ideally in the first 14KB.
5. **Entity ordering:** Organization first, then the entities that reference it.
6. **Validation:** After token substitution, JSON-encode values and validate with `JSON.parse()`, the [Google Rich Results Test](https://search.google.com/test/rich-results) and the [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for all national template types, 2 routes bound
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Tokens the build must fill:** `site-url` and `current-url` (no domain in the business records), `logo-url` and `social-urls` (no logo or social profiles on record), `base-price` (pricing is per-employee monthly and published on the pricing page per `facts/trust.yaml#pricing_stance`, but no amount is on record). The schema verifier flags any of these left unresolved.
