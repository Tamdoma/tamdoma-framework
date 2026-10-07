---
name: national-schema-recommendation
parent_skill: test-audit-technical-seo
version: "1.0.1"
inputs:
  required:
  - key: scope
    type: string
    description: Mode selector (setup|crawl|planning|validation|full|crawl-only|architecture-only|security-only)
  - key: ia_path
    type: path
    description: Path to IA deliverable.
  optional:
  - key: target_url
    type: string
    description: Website URL or local project path (validation modes)
  - key: business_name
    type: string
    description: Business name for title formatting (optional)
  - key: business_type
    type: string
    description: Business type (PLB, SAB, B2B, B2C, D2C, marketplace)
  - key: business_scope
    type: string
    description: Planning scope override (LOCAL, NATIONAL, ECOMMERCE). Auto-detected from business_type if omitted.
  - key: has_ecommerce
    type: boolean
    description: True if business has ecommerce addon. Loads ecommerce schema/meta subroutines additionally.
  - key: business_schema_type
    type: string
    description: Specific Schema.org type for local planning mode (e.g., Electrician, Dentist, Attorney). Required when scope=planning and business_scope=LOCAL.
  - key: pages
    type: array
    items_type: string
    description: Specific URLs to audit (optional)
  - key: prior_meta_mapping
    type: path
    description: Planning output path for implementation verification (optional)
  - key: prior_audit_path
    type: path
    description: Prior audit path for comparison (optional)
  - key: analytics_config_path
    type: path
    description: Analytics config path used by validation/security-audit to read security.csp_hints when analytics is in scope
  variants:
  - when:
      scope: setup
    optional:
    - key: target_url
      type: string
      description: Target website URL if already known during preflight
  - when:
      scope: crawl
    required:
    - key: target_url
      type: string
      description: Website URL to crawl through the SEO Spider integration
  - when:
      scope: planning
    required:
    - key: ia_path
      type: path
      description: Path to IA deliverable (architecture.md)
    optional:
    - key: business_schema_type
      type: string
      description: Specific Schema.org type (e.g., Electrician, Dentist). Required for LOCAL scope only.
  - when:
      scope: validation
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
  - when:
      scope: full
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
  - when:
      scope: crawl-only
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
  - when:
      scope: architecture-only
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
  - when:
      scope: security-only
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
---

# Subroutine: planning/national-schema-recommendation

## Purpose

Recommend JSON-LD schema types for national brand page types — covering B2B SaaS, B2C e-commerce, and hybrid models where pages lack geographic modifiers and focus on product/solution authority.

> *This subroutine handles national-scope schema. For local/multi-location schema, see `planning/schema-recommendation.md`.*

## When to Use

Invoke during Planning Mode (Step P4) of test-audit-technical-seo when scope is **national** (B2B or B2C).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `template_types` | array | Yes | Template types from IA (HOME, SOLUTION, INDUSTRY, RESOURCE, CASE_STUDY, PRICING, SECONDARY) |
| `business_name` | string | Yes | Brand or company name |
| `business_type` | string | Yes | `B2B` or `B2C` — determines schema nuances (e.g., SoftwareApplication vs Product) |

> **Input Resolution:** `business_type` is inferred from the IA deliverable (`architecture.md`). If ambiguous, request explicit confirmation before proceeding.

## Process

### 1. Schema Architecture for National Sites

National sites use **Organization** (not LocalBusiness) as the root entity. Google processes structured data page-by-page and cannot resolve cross-page `@id` references, so the Organization schema appears on every page — in full on the homepage, compact on inner pages.

Each page includes:
- **WebPage** (or a more specific subtype) as the page context
- **BreadcrumbList** for navigational hierarchy
- Page-specific schema types mapped below

### 2. Reference ID Convention

| ID Pattern | Entity Type | Defined On |
|------------|-------------|------------|
| `[Home_URL]#organization` | Organization | Every page (full on HOME, compact elsewhere) |
| `[Home_URL]#website` | WebSite (with SearchAction) | HOME page only |
| `[Current_URL]#webpage` | WebPage or subtype | All pages |
| `[Current_URL]#breadcrumb` | BreadcrumbList | All pages |
| `[Current_URL]#product` | Product or SoftwareApplication | SOLUTION pages |
| `[Current_URL]#article` | Article or BlogPosting | RESOURCE pages |
| `[Current_URL]#faq` | FAQPage | Pages with FAQ sections |

### 3. Page Type to Schema Mapping

| Page Type | Primary Schema | Secondary Schema | Notes |
|-----------|---------------|-----------------|-------|
| HOME | Organization, WebSite | WebPage | Full Organization with `sameAs`, `logo`, `contactPoint`. WebSite with `potentialAction` (SearchAction) if site search exists. |
| SOLUTION | Product *or* SoftwareApplication | WebPage, BreadcrumbList, Organization (compact) | Use SoftwareApplication for SaaS B2B; Product for tangible offerings. Include `offers`, `description`, `brand`. |
| INDUSTRY | WebPage | FAQPage, BreadcrumbList, Organization (compact) | Add FAQPage only if page contains an FAQ section. WebPage `specialty` or `about` can reference the industry. |
| RESOURCE (pillar) | Article | WebPage, BreadcrumbList, Organization (compact) | Pillar content uses Article with `headline`, `author`, `datePublished`, `dateModified`. |
| RESOURCE (spoke/blog) | Article *or* BlogPosting | WebPage, BreadcrumbList, Organization (compact) | BlogPosting for date-driven blog posts; Article for evergreen guides. Include `author`, `publisher`. |
| CASE STUDY | Article | WebPage, BreadcrumbList, Organization (compact) | Article with `headline`, `author`, `datePublished`. Use `about` to reference the customer or product. |
| PRICING | WebPage | FAQPage, BreadcrumbList, Organization (compact) | Add FAQPage if pricing FAQ exists. Do NOT use Product schema on pricing overview pages (no single product). |
| SECONDARY (about) | AboutPage | BreadcrumbList, Organization (compact) | Subtype of WebPage. Include `about` referencing the Organization `@id` defined on the same page. |
| SECONDARY (contact) | ContactPage | BreadcrumbList, Organization (compact) | Subtype of WebPage. Mirror `contactPoint` from Organization. |
| SECONDARY (other) | WebPage | BreadcrumbList, Organization (compact) | Generic WebPage for legal, careers, etc. |

### 4. Full Organization Schema (Homepage)

```json
{
  "@type": "Organization",
  "@id": "[Home_URL]#organization",
  "name": "[business_name]",
  "url": "[Home_URL]",
  "logo": {
    "@type": "ImageObject",
    "url": "[logo_url]"
  },
  "sameAs": ["[social_urls]"],
  "contactPoint": {
    "@type": "ContactPoint",
    "contactType": "customer service",
    "availableLanguage": "English"
  }
}
```

### 5. BreadcrumbList Template (All Pages)

```json
{
  "@type": "BreadcrumbList",
  "@id": "[Current_URL]#breadcrumb",
  "itemListElement": [
    {
      "@type": "ListItem",
      "position": 1,
      "name": "Home",
      "item": "[Home_URL]"
    },
    {
      "@type": "ListItem",
      "position": 2,
      "name": "[Parent Section]",
      "item": "[Parent_URL]"
    },
    {
      "@type": "ListItem",
      "position": 3,
      "name": "[Current Page]",
      "item": "[Current_URL]"
    }
  ]
}
```

### 6. B2B vs B2C Nuances

| Concern | B2B | B2C |
|---------|-----|-----|
| Solution pages | SoftwareApplication preferred | Product preferred |
| Author schema | Company authors acceptable | Individual authors preferred |
| Review schema | Avoid (Google penalizes fake B2B reviews) | AggregateRating if reviews exist |
| FAQ schema | High value on pricing/solution pages | High value on product pages |

## Output

Returns schema recommendations per page type with:
- Recommended `@type` values per page
- JSON-LD template snippets with placeholder tokens
- Notes on conditional schema (e.g., FAQPage only when FAQ section exists)
- One machine plan block (below)

## Machine Plan

End schema-recommendations.md with exactly one machine plan block: the marker `<!-- schema-plan:v1 -->` immediately followed by one fenced `json` block. That block is the only machine-read region of the artifact; the prose and JSON-LD examples above it stay human documentation. Emit exactly one such block per artifact — never more, never inside a section.

Plan shape (`plan_format` is the literal `"schema-plan/v1"`):

```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "national-schema-recommendation@<this file's frontmatter version>",
  "tokens": ["site-url", "business-name", "..."],
  "templates": { "<NAME>": {"@type": ["..."], "ids": {"<logical>": "<@id pattern>"}, "required_entities": ["..."], "required_properties": {"<type>": ["<prop>"]}, "required_relationships": [{"from": "<@id>", "via": "<prop>", "to": "<@id>"}]} },
  "routes": { "/route/": {"template": "<NAME>", "tokens": {"<name>": "<value>"}} }
}
```

- `scope`: `"national"`.
- `producer_revision`: `national-schema-recommendation@` + the `version` in this file's frontmatter.
- `tokens`: canonical name of every substitution token the plan uses (`[Home_URL]`/`[site-url]` → `home-url`/`site-url`, `[business_name]` → `business-name`, `[Current_URL]` → `current-url`).
- `templates`: one entry per template type this subroutine documents, keyed by the IA template-type name — HOME, SOLUTION, INDUSTRY, RESOURCE, CASE-STUDY, PRICING, SECONDARY-ABOUT, SECONDARY-CONTACT, SECONDARY-OTHER. Each entry restates the section 3 mapping and the section 4–5 graphs: `@type` values (e.g. SOLUTION → Product or SoftwareApplication per B2B/B2C), `ids` from the section 2 convention (`organization` → `[site-url]#organization`, `webpage`/`breadcrumb`/`product`/`article`/`faq` → the page's `#webpage`/`#breadcrumb`/… @id patterns; `website` → `[site-url]#website`, HOME only), `required_entities` (Organization on every page — full on HOME, compact elsewhere — plus the page type's primary schema and BreadcrumbList), `required_properties` per type, and `required_relationships` mirroring the examples (e.g. AboutPage `about → organization`, ContactPage `contactPoint → organization`). Add nothing the examples do not already require; conditional schema (FAQPage, SearchAction) stays required only when the page meets its documented condition.
- `routes`: bind every route in the artifact's page inventory — the IA/sitemap input the planning stage already holds — to its template name. Where the producer already knows a route's token values (e.g. its `current-url`), set them under that route's `tokens`.

## Validation

- [ ] Every page type in `template_types` has at least one schema recommendation
- [ ] BreadcrumbList is recommended for all pages
- [ ] Organization schema is recommended on every page (full on HOME, compact on inner pages)
- [ ] B2B/B2C distinction applied correctly (SoftwareApplication vs Product)
- [ ] FAQPage only recommended for pages with actual FAQ sections
- [ ] No LocalBusiness schema used (national scope, not local)
- [ ] All `@id` references follow the convention table
- [ ] Exactly one `<!-- schema-plan:v1 -->` + fenced json block at the end; `scope` is `national`; every page-inventory route binds a declared template; plan requirements mirror the mapping table, nothing extra
