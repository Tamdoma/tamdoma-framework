---
created: 2026-10-08
skill: test-audit-technical-seo
mode: planning
version: 2.2.0
project: spine-national
business_type: B2B
business_schema_type: Organization
status: complete
---

# Schema Recommendations: spine-national

> Schema patterns follow `subroutines/planning/national-schema-recommendation.md` (v1.0.2). The marked machine plan at the end of this file is the only machine-read region. Everything above it is human documentation.

## Overview

National B2B scope. Organization is the root entity, not LocalBusiness. Every page carries the Organization alongside its page-specific entities in one `@graph`, so every `@id` reference resolves on the same page.

**Business:** Spine Cloud Systems (B2B SaaS, cloud inventory platform for mid-market distributors)
**Business Type:** B2B
**Site URL:** https://spine.example.com/
**IA Source:** /.spec/workspaces/schema-spine/deliverables/architecture/spine-national-ia/ia.md

---

## Self-Contained Schema Pattern

Google processes structured data page by page and cannot resolve cross-page `@id` references. Each page includes the Organization entity with the same `@id` (`https://spine.example.com/#organization`). Only the property depth varies: full on HOME, compact (name, url) elsewhere.

---

## Reference ID Convention

| ID Pattern | Entity | Defined On |
|------------|--------|------------|
| `[site-url]#organization` | Organization | Every page |
| `[site-url]#website` | WebSite | HOME only |
| `[page-url]#webpage` | WebPage / AboutPage / ContactPage | All pages |
| `[page-url]#breadcrumb` | BreadcrumbList | All pages |
| `[page-url]#product` | SoftwareApplication | SOLUTION pages |
| `[page-url]#article` | Article | RESOURCE and CASE-STUDY pages |

`[page-url]` is the subroutine's `[Current_URL]`. The handoff names this token `page-url`, so the plan uses that name.

---

## Page Inventory to Schema

| Route | IA Template | Plan Template | @type values in @graph |
|-------|-------------|---------------|------------------------|
| / | HOME | HOME | Organization (full), WebSite, WebPage, BreadcrumbList |
| /platform/ | SOLUTION | SOLUTION | Organization (compact), SoftwareApplication, WebPage, BreadcrumbList |
| /about/ | ABOUT | SECONDARY-ABOUT | Organization (compact), AboutPage, BreadcrumbList |
| /contact/ | CONTACT | SECONDARY-CONTACT | Organization (compact, with contactPoint), ContactPage, BreadcrumbList |

The plan also declares INDUSTRY, RESOURCE, CASE-STUDY, PRICING, and SECONDARY-OTHER templates. No route in this IA binds them.

---

## Decisions and Gaps

1. **SoftwareApplication on /platform/.** B2B SaaS uses SoftwareApplication, not Product. It links to the Organization through `publisher`, because schema.org does not define `brand` on SoftwareApplication.
2. **No `offers` on /platform/.** The IA has no pricing. Without `offers`, the page is not eligible for Google's software app rich result. Add `offers` once pricing is defined.
3. **No `logo` or `sameAs` on the HOME Organization.** The IA has no logo URL or social profiles, so they are left out instead of shipping placeholders. Add them once known.
4. **No SearchAction on WebSite.** The IA defines no site search.
5. **No FAQPage anywhere.** No IA page declares an FAQ section.
6. **BreadcrumbList on HOME.** The subroutine's ID convention, machine plan rule, and validation checklist require it on every page. Its mapping table row for HOME omits it. HOME carries a single-item list.
7. **No Review or AggregateRating.** B2B guidance says to avoid them.

---

## Resolved JSON-LD by Route

Each block below is the injector output (`inject-schema-facts.ts`) for that route, with every token resolved. Place it in one `<script type="application/ld+json">` in `<head>`.

### Home (`/`, template HOME)

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://spine.example.com/#organization",
      "name": "Spine Cloud Systems",
      "url": "https://spine.example.com/",
      "contactPoint": {
        "@type": "ContactPoint",
        "contactType": "customer service",
        "availableLanguage": "English"
      }
    },
    {
      "@type": "WebSite",
      "@id": "https://spine.example.com/#website",
      "name": "Spine Cloud Systems",
      "url": "https://spine.example.com/",
      "publisher": {
        "@id": "https://spine.example.com/#organization"
      }
    },
    {
      "@type": "WebPage",
      "@id": "https://spine.example.com/#webpage",
      "url": "https://spine.example.com/",
      "isPartOf": {
        "@id": "https://spine.example.com/#website"
      },
      "about": {
        "@id": "https://spine.example.com/#organization"
      },
      "breadcrumb": {
        "@id": "https://spine.example.com/#breadcrumb"
      }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "https://spine.example.com/#breadcrumb",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://spine.example.com/"
        }
      ]
    }
  ]
}
```

### Platform (`/platform/`, template SOLUTION)

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://spine.example.com/#organization",
      "name": "Spine Cloud Systems",
      "url": "https://spine.example.com/"
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://spine.example.com/platform/#product",
      "name": "Inventory Management Platform",
      "description": "Cloud inventory platform for mid-market distributors.",
      "url": "https://spine.example.com/platform/",
      "publisher": {
        "@id": "https://spine.example.com/#organization"
      }
    },
    {
      "@type": "WebPage",
      "@id": "https://spine.example.com/platform/#webpage",
      "url": "https://spine.example.com/platform/",
      "mainEntity": {
        "@id": "https://spine.example.com/platform/#product"
      },
      "breadcrumb": {
        "@id": "https://spine.example.com/platform/#breadcrumb"
      }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "https://spine.example.com/platform/#breadcrumb",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://spine.example.com/"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "Platform",
          "item": "https://spine.example.com/platform/"
        }
      ]
    }
  ]
}
```

### About (`/about/`, template SECONDARY-ABOUT)

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://spine.example.com/#organization",
      "name": "Spine Cloud Systems",
      "url": "https://spine.example.com/"
    },
    {
      "@type": "AboutPage",
      "@id": "https://spine.example.com/about/#webpage",
      "url": "https://spine.example.com/about/",
      "about": {
        "@id": "https://spine.example.com/#organization"
      },
      "breadcrumb": {
        "@id": "https://spine.example.com/about/#breadcrumb"
      }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "https://spine.example.com/about/#breadcrumb",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://spine.example.com/"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "About",
          "item": "https://spine.example.com/about/"
        }
      ]
    }
  ]
}
```

### Contact (`/contact/`, template SECONDARY-CONTACT)

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://spine.example.com/#organization",
      "name": "Spine Cloud Systems",
      "url": "https://spine.example.com/",
      "contactPoint": {
        "@type": "ContactPoint",
        "contactType": "customer service",
        "availableLanguage": "English"
      }
    },
    {
      "@type": "ContactPage",
      "@id": "https://spine.example.com/contact/#webpage",
      "url": "https://spine.example.com/contact/",
      "about": {
        "@id": "https://spine.example.com/#organization"
      },
      "breadcrumb": {
        "@id": "https://spine.example.com/contact/#breadcrumb"
      }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "https://spine.example.com/contact/#breadcrumb",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://spine.example.com/"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "Contact",
          "item": "https://spine.example.com/contact/"
        }
      ]
    }
  ]
}
```

---

## Implementation Notes

1. **One graph per page:** Emit the route's resolved `@graph` from the machine plan as one JSON-LD script. Do not split entities across multiple scripts.
2. **Entity order:** Organization first, then the entities that reference it.
3. **Consistent @id:** `https://spine.example.com/#organization` on every page.
4. **Encoding:** JSON-encode values. Escape any `</script>` sequence as `<\/script>`.
5. **Testing:** [Google Rich Results Test](https://search.google.com/test/rich-results) and [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 4 routes, with 9 national templates declared
- **Next Skill:** dev-build-astro (dev-assemble-batch reads this file as `schema_recommendations_path`)
- **Related:** See `meta-mapping.md` for titles and descriptions
- **Notes:** Every route's `tokens` map in the plan carries resolved `site-url`, `page-url`, and `business-name` values, plus any page-specific tokens its template uses. No bracket token remains for bound routes.

---

## Machine Plan

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "national-schema-recommendation@1.0.2",
  "tokens": ["site-url", "page-url", "business-name", "page-name", "product-name", "product-description", "parent-name", "parent-url", "headline", "date-published", "date-modified", "customer-name"],
  "templates": {
    "HOME": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]", "contactPoint": {"@type": "ContactPoint", "contactType": "customer service", "availableLanguage": "English"}},
        {"@type": "WebSite", "@id": "[site-url]#website", "name": "[business-name]", "url": "[site-url]", "publisher": {"@id": "[site-url]#organization"}},
        {"@type": "WebPage", "@id": "[page-url]#webpage", "url": "[page-url]", "isPartOf": {"@id": "[site-url]#website"}, "about": {"@id": "[site-url]#organization"}, "breadcrumb": {"@id": "[page-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[page-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}]}
      ]
    },
    "SOLUTION": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "SoftwareApplication", "@id": "[page-url]#product", "name": "[product-name]", "description": "[product-description]", "url": "[page-url]", "publisher": {"@id": "[site-url]#organization"}},
        {"@type": "WebPage", "@id": "[page-url]#webpage", "url": "[page-url]", "mainEntity": {"@id": "[page-url]#product"}, "breadcrumb": {"@id": "[page-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[page-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]"}]}
      ]
    },
    "INDUSTRY": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "WebPage", "@id": "[page-url]#webpage", "url": "[page-url]", "about": {"@id": "[site-url]#organization"}, "breadcrumb": {"@id": "[page-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[page-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[parent-name]", "item": "[parent-url]"}, {"@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[page-url]"}]}
      ]
    },
    "RESOURCE": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "Article", "@id": "[page-url]#article", "headline": "[headline]", "datePublished": "[date-published]", "dateModified": "[date-modified]", "author": {"@id": "[site-url]#organization"}, "publisher": {"@id": "[site-url]#organization"}, "mainEntityOfPage": {"@id": "[page-url]#webpage"}},
        {"@type": "WebPage", "@id": "[page-url]#webpage", "url": "[page-url]", "breadcrumb": {"@id": "[page-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[page-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[parent-name]", "item": "[parent-url]"}, {"@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[page-url]"}]}
      ]
    },
    "CASE-STUDY": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "Article", "@id": "[page-url]#article", "headline": "[headline]", "datePublished": "[date-published]", "author": {"@id": "[site-url]#organization"}, "about": {"@type": "Organization", "name": "[customer-name]"}, "mainEntityOfPage": {"@id": "[page-url]#webpage"}},
        {"@type": "WebPage", "@id": "[page-url]#webpage", "url": "[page-url]", "breadcrumb": {"@id": "[page-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[page-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[parent-name]", "item": "[parent-url]"}, {"@type": "ListItem", "position": 3, "name": "[page-name]", "item": "[page-url]"}]}
      ]
    },
    "PRICING": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "WebPage", "@id": "[page-url]#webpage", "url": "[page-url]", "about": {"@id": "[site-url]#organization"}, "breadcrumb": {"@id": "[page-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[page-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]"}]}
      ]
    },
    "SECONDARY-ABOUT": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "AboutPage", "@id": "[page-url]#webpage", "url": "[page-url]", "about": {"@id": "[site-url]#organization"}, "breadcrumb": {"@id": "[page-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[page-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]"}]}
      ]
    },
    "SECONDARY-CONTACT": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]", "contactPoint": {"@type": "ContactPoint", "contactType": "customer service", "availableLanguage": "English"}},
        {"@type": "ContactPage", "@id": "[page-url]#webpage", "url": "[page-url]", "about": {"@id": "[site-url]#organization"}, "breadcrumb": {"@id": "[page-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[page-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]"}]}
      ]
    },
    "SECONDARY-OTHER": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "[business-name]", "url": "[site-url]"},
        {"@type": "WebPage", "@id": "[page-url]#webpage", "url": "[page-url]", "about": {"@id": "[site-url]#organization"}, "breadcrumb": {"@id": "[page-url]#breadcrumb"}},
        {"@type": "BreadcrumbList", "@id": "[page-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}, {"@type": "ListItem", "position": 2, "name": "[page-name]", "item": "[page-url]"}]}
      ]
    }
  },
  "routes": {
    "/": {"template": "HOME", "tokens": {"site-url": "https://spine.example.com/", "page-url": "https://spine.example.com/", "business-name": "Spine Cloud Systems"}},
    "/platform/": {"template": "SOLUTION", "tokens": {"site-url": "https://spine.example.com/", "page-url": "https://spine.example.com/platform/", "business-name": "Spine Cloud Systems", "page-name": "Platform", "product-name": "Inventory Management Platform", "product-description": "Cloud inventory platform for mid-market distributors."}},
    "/about/": {"template": "SECONDARY-ABOUT", "tokens": {"site-url": "https://spine.example.com/", "page-url": "https://spine.example.com/about/", "business-name": "Spine Cloud Systems", "page-name": "About"}},
    "/contact/": {"template": "SECONDARY-CONTACT", "tokens": {"site-url": "https://spine.example.com/", "page-url": "https://spine.example.com/contact/", "business-name": "Spine Cloud Systems", "page-name": "Contact"}}
  }
}
```
