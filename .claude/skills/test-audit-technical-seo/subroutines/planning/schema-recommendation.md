---
name: schema-recommendation
parent_skill: test-audit-technical-seo
version: "1.0.4"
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

# Subroutine: planning/schema-recommendation

## Purpose

Recommend JSON-LD schema types for each page template type using **Self-Contained Page Architecture** — every page includes the organization entity alongside page-specific schemas so that all `@id` references resolve on the same page.

> *This file is the authoritative source for self-contained schema templates. Other skill files reference these patterns.*

## When to Use

Invoke during Planning Mode (Step P4) of test-audit-technical-seo.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `page_plan_path` | path | Yes | IA page plan; its `routes[]` are the planned pages |
| `wireframes_path` | path | Yes | Wireframes dir, read per route through the shared reader |
| `business_data_path` | path | Yes | Client business folder |
| `business_schema_type` | string | Yes | Most specific Schema.org type (e.g., Electrician, Plumber, Dentist) |

> **Input Resolution:** The planned pages are exactly the page plan's `routes[]`. Each route's template type and section ids come from `bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes <wireframes_path> --route <route>`, which prints `stem`, `template_type`, `sections`, `page_brief` and `locks`. PLB or SAB comes from each office's `offices[].office_type` (`plb` or `sab`) in the page plan. Business name, address and other entity values come from the business records under `business_data_path`. Office coordinates come from `facts/office-coordinates.yaml` under `business_data_path`: `offices[]` holds one row per office of `facts/gbp-profiles.yaml`, in the same order, each `{name, coordinates: {latitude, longitude} | null}`. Never write sections or slugs.

### Common Business Schema Types

See **Canonical LocalBusiness Subtypes Reference** in `libraries/schema-structured-data-guide.md` for the full categorized list. Full list: https://schema.org/LocalBusiness

## Process

### 1. Self-Contained Page Architecture

Google processes structured data **page-by-page** — it cannot resolve cross-page `@id` references. Every page must therefore include the organization/business entity schema alongside its page-specific schema, so that all `@id` references are resolvable within the same `@graph`.

Each schema object follows the **Semantic Triple** model (Subject → Predicate → Object):
- **Subject:** Unique `@id` (e.g., `[URL]#organization`)
- **Predicate:** Schema.org property (e.g., `provider`, `mainEntity`, `parentOrganization`)
- **Object:** Value or referenced `@id` — which must be defined on the same page

### 2. Reference ID Convention

| ID Pattern | Entity Type | Defined On |
|------------|-------------|------------|
| `[Home_URL]#organization` | LocalBusiness (full or compact) | Every page (full on HOME, compact elsewhere) |
| `[Current_URL]#location` | Branch LocalBusiness | LOCATION pages |
| `[Current_URL]#service` | Service offering | SERVICE* pages |
| `[Current_URL]#webpage` | Page context | All pages |

**Token aliases:** Kit templates use `[site-url]` in place of `[Home_URL]`. Both tokens refer to the homepage base URL. The critical invariant is that the organization `@id` always uses the **homepage URL** — never a subpage URL.

### 3. Compact vs Full Organization

| Rendering | Used On | Properties Included |
|-----------|---------|---------------------|
| **Full** | HOME only | name, url, telephone, address, geo (when the office has coordinates), openingHoursSpecification, sameAs, priceRange, email, description, logo |
| **Compact** | All other pages | name, url, telephone, address, geo (when the office has coordinates, never on SERVICE-AREA or SERVICE-AREA-COMBO) (+ optional: logo if available) |

The compact set covers Google's required LocalBusiness properties (`name`, `address`) and key recommended ones (`telephone`, `geo`, `url`). The `logo` property is optional but recommended — low cost, helps Knowledge Panel association.

### 4. Business Type Applicability

The Template column is the route view's `template_type`. PLB and SAB follow the office's `office_type`.

| Template | PLB | SAB | Primary Schema |
|----------|-----|-----|----------------|
| HOME | ✓ | ✓ | LocalBusiness (Master, full) + WebPage |
| CUSTOM | ✓ | ✓ | LocalBusiness (compact) + WebPage |
| LOCATION | ✓ | - | LocalBusiness (branch) + inlined parentOrganization + WebPage |
| SERVICE | ✓ | ✓ | LocalBusiness (compact) + Service |
| SERVICE-LOCATION | ✓ | - | LocalBusiness (compact) + Service + areaServed:City |
| SERVICE-AREA | - | ✓ | LocalBusiness (compact) + Service + areaServed:AdministrativeArea |
| SERVICE-AREA-COMBO | - | ✓ | LocalBusiness (compact) + Service + areaServed:[AdministrativeArea] |
| SECONDARY (About) | ✓ | ✓ | LocalBusiness (compact) + AboutPage |
| SECONDARY (Contact) | ✓ | ✓ | LocalBusiness (compact) + ContactPage |

### 5. JSON-LD String Safety

All template placeholders (e.g., `[Business Name]`, `[Service Name]`) are interpolated into JSON string values. Before deployment:
1. **JSON-encode** all substituted values — escape `"`, `\`, `/`, and control characters per RFC 8259
2. **Sanitize for HTML context** — any literal `</script>` in a value must be escaped as `<\/script>`
3. **Validate** the resulting JSON-LD with `JSON.parse()` or Google's Rich Results Test

---

## Base Templates

### A. Master LocalBusiness (HOME)
*Defines the full organization entity. All other pages include a compact version with the same `@id`.*

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "[Business_Schema_Type]",
      "@id": "[Home_URL]#organization",
      "name": "[Business Name]",
      "description": "[Business description]",
      "url": "[Home_URL]",
      "telephone": "[Phone]",
      "email": "[Email]",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "[Street]",
        "addressLocality": "[City]",
        "addressRegion": "[State]",
        "postalCode": "[ZIP]",
        "addressCountry": "US"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": "[LAT]",
        "longitude": "[LONG]"
      },
      "openingHoursSpecification": [
        {
          "@type": "OpeningHoursSpecification",
          "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          "opens": "[Opens]",
          "closes": "[Closes]"
        }
      ],
      "sameAs": [
        "[Facebook_URL]",
        "[Instagram_URL]"
      ],
      "priceRange": "[Price Range]",
      "logo": {
        "@type": "ImageObject",
        "url": "[Logo_URL]"
      }
    },
    {
      "@type": "WebPage",
      "@id": "[Home_URL]#webpage",
      "url": "[Home_URL]",
      "mainEntity": { "@id": "[Home_URL]#organization" }
    }
  ]
}
```

### B. Service (SERVICE, SERVICE-LOCATION, SERVICE-AREA)
*Self-contained: compact organization + Service in same `@graph`. The `provider` reference resolves on-page. SERVICE and SERVICE-LOCATION keep `geo`. SERVICE-AREA and SERVICE-AREA-COMBO drop the `geo` object.*

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "[Business_Schema_Type]",
      "@id": "[Home_URL]#organization",
      "name": "[Business Name]",
      "url": "[Home_URL]",
      "telephone": "[Phone]",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "[Street]",
        "addressLocality": "[City]",
        "addressRegion": "[State]",
        "postalCode": "[ZIP]"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": "[LAT]",
        "longitude": "[LONG]"
      }
    },
    {
      "@type": "Service",
      "@id": "[Service_URL]#service",
      "name": "[Service Name]",
      "provider": { "@id": "[Home_URL]#organization" },
      "areaServed": { "@type": "[AreaType]", "name": "[Area Name]" },
      "description": "[15-20 word declarative description]"
    }
  ]
}
```

**`areaServed` variations:**
| Template | AreaType | Example |
|----------|----------|---------|
| SERVICE | City | `"name": "Austin"` |
| SERVICE-LOCATION | City | `"name": "Downtown Austin"` |
| SERVICE-AREA | AdministrativeArea | `"name": "Travis County"` |
| SERVICE-AREA-COMBO | Array of AdministrativeArea | See below |

**SERVICE-AREA-COMBO** — only the `areaServed` property differs (uses array):
```json
"areaServed": [
  { "@type": "AdministrativeArea", "name": "Travis County" },
  { "@type": "AdministrativeArea", "name": "Williamson County" }
]
```

### C. Location Branch (LOCATION - PLB only)
*Branch entity with inlined `parentOrganization`. The parent is inlined with properties AND includes `@id: [Home_URL]#organization` for entity reconciliation.*

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "[Business_Schema_Type]",
      "@id": "[Location_URL]#location",
      "name": "[Business Name] - [Location]",
      "url": "[Location_URL]",
      "parentOrganization": {
        "@type": "[Business_Schema_Type]",
        "@id": "[Home_URL]#organization",
        "name": "[Business Name]",
        "url": "[Home_URL]",
        "telephone": "[Phone]"
      },
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "[Street]",
        "addressLocality": "[City]",
        "addressRegion": "[State]",
        "postalCode": "[ZIP]"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": "[LAT]",
        "longitude": "[LONG]"
      }
    },
    {
      "@type": "WebPage",
      "@id": "[Location_URL]#webpage",
      "mainEntity": { "@id": "[Location_URL]#location" }
    }
  ]
}
```

### D. Page (CUSTOM, SECONDARY)
*Self-contained: compact organization + page-type schema in same `@graph`. The `mainEntity` reference resolves on-page.*

| Page Type | @type | mainEntity |
|-----------|-------|------------|
| CUSTOM | WebPage | `[Home_URL]#organization` |
| SECONDARY (About) | AboutPage | `[Home_URL]#organization` |
| SECONDARY (Contact) | ContactPage | `[Home_URL]#organization` |

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "[Business_Schema_Type]",
      "@id": "[Home_URL]#organization",
      "name": "[Business Name]",
      "url": "[Home_URL]",
      "telephone": "[Phone]",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "[Street]",
        "addressLocality": "[City]",
        "addressRegion": "[State]",
        "postalCode": "[ZIP]"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": "[LAT]",
        "longitude": "[LONG]"
      }
    },
    {
      "@type": "[PageType]",
      "@id": "[Current_URL]#webpage",
      "url": "[Current_URL]",
      "mainEntity": { "@id": "[Home_URL]#organization" }
    }
  ]
}
```

### BreadcrumbList

BreadcrumbList schema should be included in the same `@graph` array for consistency. It does not reference the organization `@id`, so it is structurally independent but benefits from being in a single JSON-LD block. Add as an additional item in the `@graph` array:

```json
{
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Home", "item": "[Home_URL]" },
    { "@type": "ListItem", "position": 2, "name": "[Page Name]", "item": "[Page_URL]" }
  ]
}
```

---

## Output

Returns schema-recommendations.md containing self-contained JSON-LD templates per page type, plus one machine plan block and one sources block (below).

## Machine Plan

Write exactly one machine plan block: the marker `<!-- schema-plan:v1 -->` immediately followed by one fenced `json` block. That block is the only machine-read region of the artifact; the prose and JSON-LD examples above it stay human documentation. Emit exactly one such block per artifact — never more, never inside a section.

Plan shape (`plan_format` is the literal `"schema-plan/v1"`):

```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "schema-recommendation@<this file's frontmatter version>",
  "tokens": ["site-url", "business-name", "..."],
  "templates": { "<NAME>": {"graph": [{"@type": "...", "@id": "<@id pattern>", "...": "..."}]} },
  "routes": { "/route": {"template": "<NAME>", "tokens": {"<name>": "<value>"}} }
}
```

- `scope`: `"local"`.
- `producer_revision`: `schema-recommendation@` + the `version` in this file's frontmatter.
- `tokens`: canonical name of every substitution token the plan uses. Bracket tokens inside graphs keep their existing spelling (`[Home_URL]`, `[site-url]` → `home-url`/`site-url`; `[Business Name]` → `business-name`).
- `templates`: one entry per template type this subroutine documents, keyed by the template-type name the route views carry — HOME, LOCATION, SERVICE, SERVICE-LOCATION, SERVICE-AREA, SERVICE-AREA-COMBO, CUSTOM, SECONDARY-ABOUT, SECONDARY-CONTACT. Each entry is `{ "graph": [...] }` carrying the entity array of this doc's own template example verbatim, bracket tokens kept (`[site-url]#organization`, `[page-url]#service`, `[city-slug]`, `[Service Name]`, ...). Every `@type` is a literal Schema.org type name, never a bracket token, because the reader requires each top-level type exactly as written: put the handoff's `business_schema_type` where the example says `[Business_Schema_Type]`, and the concrete type where it says `[PageType]` or `[AreaType]`. Include a BreadcrumbList entity in the array when the example adds it. Add nothing the examples do not already carry. SERVICE-AREA and SERVICE-AREA-COMBO graphs carry no `geo`. The reader derives the checkable requirements — ids, required entities/properties/relationships — from this graph; do not author descriptor fields. Properties that take different values use different tokens: opening-hours `opens`/`closes` are `[Opens]`/`[Closes]`, never one shared token.
- `routes`: bind every page-plan route to the template its view's `template_type` names, or to its `-NO-GEO` variant under the office geo rule below. Where the producer already knows a route's token values (e.g. its `page-url`/`current-url`, `city-slug`, `service-slug`), set them under that route's `tokens`.
- Office geo: a route's geo office is, for `LOCATION`, the office of that route's view. For `HOME` and every other template with the compact organization, it is the office whose address the organization entity carries. Read that office's row in `facts/office-coordinates.yaml`. When it has coordinates, the route binds the base template, and its `tokens` set `lat` and `long` to the record numbers as strings (for example `"lat": "42.8754464"`). When its coordinates are null, the route binds `<TEMPLATE>-NO-GEO` (for example `LOCATION-NO-GEO`). That template's graph is the base template's graph with every `geo` key removed. Emit a `-NO-GEO` entry in `templates` only when a route binds it. SERVICE-AREA and SERVICE-AREA-COMBO routes bind their base template and set no `lat`/`long`. A plan with no geo-bearing route lists no `lat`/`long` in `tokens`.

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

- [ ] **Specificity Check:** Is `@type` the most specific Schema.org subtype (not generic LocalBusiness)?
- [ ] **Self-Contained Check:** Does every template include the organization entity on-page (not just a bare `@id` ref)?
- [ ] **Same-Page Resolution Check:** Do all `@id` references resolve to an entity defined in the same `@graph`?
- [ ] **Entity Identity Check:** Is the organization `@id` consistently `[Home_URL]#organization` across all templates?
- [ ] **No Dangling References:** No `@id` is referenced without the entity being defined on the same page.
- [ ] **Efficiency Check:** Is JSON-LD in `<head>` (first 14kb)?
- [ ] **Business Type Check:** Schema matches each office's PLB/SAB `office_type`?
- [ ] **Machine Plan Check:** Exactly one `<!-- schema-plan:v1 -->` + fenced json block before the sources block; `scope` is `local`; every page-plan route binds a declared template; plan requirements mirror the templates, nothing extra.
- [ ] **Office Geo Check:** Every route bound to a geo-bearing template sets `lat`/`long` from its geo office's row in `facts/office-coordinates.yaml`; a null office binds `<TEMPLATE>-NO-GEO`; SERVICE-AREA types carry no `geo`; `lat`/`long` appear in `tokens` only when some route binds a geo-bearing template.
- [ ] **Sources Check:** One `<!-- schema-sources:v1 -->` block after the plan; every top-level entity of each route's template cites a section of that route or an existing business fact.
