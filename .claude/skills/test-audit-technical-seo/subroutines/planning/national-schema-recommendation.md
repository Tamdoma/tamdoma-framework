---
name: national-schema-recommendation
parent_skill: test-audit-technical-seo
version: "1.0.2"
inputs:
  required:
  - key: scope
    type: string
    description: Mode selector (setup|crawl|planning|validation|full|crawl-only|architecture-only|security-only)
  - key: page_plan_path
    type: path
    description: IA page plan (page-plan.yaml); its routes[] are the planned pages.
  - key: wireframes_path
    type: path
    description: Wireframes dir, read per route through read-wireframes.ts.
  - key: business_data_path
    type: path
    description: Client business folder.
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
    description: Analytics config path used by analytics-in-scope audit flows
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
    - key: page_plan_path
      type: path
      description: IA page plan (page-plan.yaml); its routes[] are the planned pages.
    - key: wireframes_path
      type: path
      description: Wireframes dir, read per route through read-wireframes.ts.
    - key: business_data_path
      type: path
      description: Client business folder.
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
| `page_plan_path` | path | Yes | IA page plan; its `routes[]` are the planned pages |
| `wireframes_path` | path | Yes | Wireframes dir, read per route through the shared reader |
| `business_data_path` | path | Yes | Client business folder |
| `business_name` | string | Yes | Brand or company name |
| `business_type` | string | Yes | `B2B` or `B2C` — determines schema nuances (e.g., SoftwareApplication vs Product) |

> **Input Resolution:** The planned pages are exactly the page plan's `routes[]`. Each route's template type (HOME, SOLUTION, INDUSTRY, RESOURCE, CASE_STUDY, PRICING, SECONDARY) and section ids come from `bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes <wireframes_path> --route <route>`, which prints `stem`, `template_type`, `sections`, `page_brief` and `locks`. `business_type` and entity values come from the handoff and the business records under `business_data_path`. If `business_type` is ambiguous, request explicit confirmation before proceeding. Never write sections or slugs.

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

### 3. Page Type to Schema Mapping

The Page Type column is the route view's `template_type`. FAQPage is not used: FAQ rich results stopped 2026-05.

| Page Type | Primary Schema | Secondary Schema | Notes |
|-----------|---------------|-----------------|-------|
| HOME | Organization, WebSite | WebPage | Full Organization with `sameAs`, `logo`, `contactPoint`. WebSite with `potentialAction` (SearchAction) if site search exists. |
| SOLUTION | Product *or* SoftwareApplication | WebPage, BreadcrumbList, Organization (compact) | Use SoftwareApplication for SaaS B2B; Product for tangible offerings. Include `offers`, `description`, `brand`. |
| INDUSTRY | WebPage | BreadcrumbList, Organization (compact) | WebPage `specialty` or `about` can reference the industry. |
| RESOURCE (pillar) | Article | WebPage, BreadcrumbList, Organization (compact) | Pillar content uses Article with `headline`, `author`, `datePublished`, `dateModified`. |
| RESOURCE (spoke/blog) | Article *or* BlogPosting | WebPage, BreadcrumbList, Organization (compact) | BlogPosting for date-driven blog posts; Article for evergreen guides. Include `author`, `publisher`. |
| CASE STUDY | Article | WebPage, BreadcrumbList, Organization (compact) | Article with `headline`, `author`, `datePublished`. Use `about` to reference the customer or product. |
| PRICING | WebPage | BreadcrumbList, Organization (compact) | Do NOT use Product schema on pricing overview pages (no single product). |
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

## Output

Returns schema recommendations per page type with:
- Recommended `@type` values per page
- JSON-LD template snippets with placeholder tokens
- Notes on conditional schema (e.g., SearchAction only when site search exists)
- One machine plan block and one sources block (below)

## Machine Plan

Write exactly one machine plan block: the marker `<!-- schema-plan:v1 -->` immediately followed by one fenced `json` block. That block is the only machine-read region of the artifact; the prose and JSON-LD examples above it stay human documentation. Emit exactly one such block per artifact — never more, never inside a section.

Plan shape (`plan_format` is the literal `"schema-plan/v1"`):

```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "national-schema-recommendation@<this file's frontmatter version>",
  "tokens": ["site-url", "business-name", "..."],
  "templates": { "<NAME>": {"graph": [{"@type": "...", "@id": "<@id pattern>", "...": "..."}]} },
  "routes": { "/route": {"template": "<NAME>", "tokens": {"<name>": "<value>"}} }
}
```

- `scope`: `"national"`.
- `producer_revision`: `national-schema-recommendation@` + the `version` in this file's frontmatter.
- `tokens`: canonical name of every substitution token the plan uses (`[Home_URL]`/`[site-url]` → `home-url`/`site-url`, `[business_name]` → `business-name`, `[Current_URL]` → `current-url`).
- `templates`: one entry per template type this subroutine documents, keyed by the template-type name the route views carry — HOME, SOLUTION, INDUSTRY, RESOURCE, CASE-STUDY, PRICING, SECONDARY-ABOUT, SECONDARY-CONTACT, SECONDARY-OTHER. Each entry is `{ "graph": [...] }` carrying the entity array of this doc's own template example verbatim per the section 3 mapping — bracket tokens and the section 2 `@id` convention kept (`[site-url]#organization`, the page's `#webpage`/`#breadcrumb`/`#product`/`#article` patterns, `[site-url]#website` on HOME only), `@type` values as the examples resolve them (e.g. SOLUTION → Product or SoftwareApplication per B2B/B2C), Organization on every page (full on HOME, compact elsewhere) plus the page type's primary schema and BreadcrumbList. Conditional entities (SearchAction) appear in the graph only when the page meets the documented condition. Add nothing the examples do not already carry. The reader derives the checkable requirements — ids, required entities/properties/relationships — from this graph; do not author descriptor fields.
- `routes`: bind every page-plan route to the template its view's `template_type` names. Where the producer already knows a route's token values (e.g. its `current-url`), set them under that route's `tokens`.

## Sources Block

After the machine plan block, write one sources block: the marker `<!-- schema-sources:v1 -->` followed by one fenced `json` block.

```json
{ "routes": { "/route": { "<entity @id as written in the template graph>": { "section": "<section id>" } } } }
```

- Give every top-level graph entity of each planned route's bound template one entry, keyed by its `@id` exactly as the template graph writes it.
- `{ "section": "<id>" }` cites a section from that route's own `sections` list in its read-wireframes view.
- `{ "fact": "<business-relative file>[#key.path]" }` cites a business record instead, for example `facts/trust.yaml#disclosures` or `business/info.md`. The file must exist under `business_data_path`, and a `#key.path` must resolve to a non-blank value.
- Cite whichever section or fact backs the entity.

## Validation

- [ ] Every route view `template_type` has at least one schema recommendation
- [ ] BreadcrumbList is recommended for all pages
- [ ] Organization schema is recommended on every page (full on HOME, compact on inner pages)
- [ ] B2B/B2C distinction applied correctly (SoftwareApplication vs Product)
- [ ] No LocalBusiness schema used (national scope, not local)
- [ ] All `@id` references follow the convention table
- [ ] Exactly one `<!-- schema-plan:v1 -->` + fenced json block before the sources block; `scope` is `national`; every page-plan route binds a declared template; plan requirements mirror the mapping table, nothing extra
- [ ] One `<!-- schema-sources:v1 -->` block after the plan; every top-level entity of each route's template cites a section of that route or an existing business fact
