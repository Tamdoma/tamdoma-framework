---
name: arch-create-ia
description: |
  Designs website information architecture for any business scope: local (PLB/SAB), national (B2B/B2C), and e-commerce. Creates URL hierarchies, page taxonomy, and navigation structure. Detects business scope automatically and loads the appropriate process kit. Does not write page content — this skill only defines site structure.
version: "3.0.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: high
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: architecture

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff

inputs:
  required:
    - key: business_info_path
      type: path
      description: "Structured business info file"
    - key: output_path
      type: path
      description: "Where to write deliverables"
  optional:
    - key: business_type
      type: enum
      values: [PLB, SAB]
      description: "Physical Location Business or Service Area Business (local scope, auto-detected)"
    - key: business_scope
      type: enum
      values: [LOCAL, NATIONAL, ECOMMERCE]
      description: "Business scope (auto-detected if absent)"
    - key: business_model
      type: enum
      values: [B2B, B2C, B2B2C, D2C]
      description: "Business model for national scope (auto-detected)"
    - key: has_ecommerce
      type: boolean
      default: false
      description: "Whether business also sells products online (triggers addon process)"
    - key: ecommerce_model
      type: enum
      values: [B2C, DTC, MARKETPLACE, B2B]
      description: "E-commerce model for ecommerce scope (auto-detected)"
    - key: category_hub_pages
      type: boolean
      default: false
      description: "Whether to create dedicated category hub pages (local scope)"
    - key: location_addresses
      type: array
      description: "Physical location addresses (local PLB)"
    - key: service_areas
      type: array
      description: "Counties/regions served (local SAB)"

kit:
  quickref: kit/quickref.md
  contracts: kit/contracts.md
  process-local: kit/process-local.md
  process-national: kit/process-national.md
  process-ecommerce: kit/process-ecommerce.md
  process-ecommerce-addon: kit/process-ecommerce-addon.md
  template-plb: kit/architecture-template-physical-location-business.md
  template-sab: kit/architecture-template-service-area-business.md
  template-b2b: kit/architecture-template-b2b.md
  template-b2c: kit/architecture-template-b2c.md
  template-ecommerce: kit/architecture-template-ecommerce.md

libraries:
  required:
    - path: libraries/geo-hierarchy-guide.md
      purpose: Geographic hierarchy patterns (local SAB)
    - path: libraries/location-page-guide.md
      purpose: Location page structure (local PLB)
    - path: libraries/content-hub-guide.md
      purpose: Pillar-spoke methodology (national)
    - path: libraries/national-keyword-guide.md
      purpose: Topical authority keywords (national)
    - path: libraries/industry-page-guide.md
      purpose: Industry vertical structure (national B2B)
    - path: libraries/ecommerce-ia-guide.md
      purpose: Product catalog IA patterns (ecommerce)
    - path: libraries/product-page-guide.md
      purpose: Product page structure (ecommerce)

context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries:
        - libraries/geo-hierarchy-guide.md
        - libraries/location-page-guide.md
        - libraries/content-hub-guide.md
        - libraries/national-keyword-guide.md
        - libraries/industry-page-guide.md
        - libraries/ecommerce-ia-guide.md
        - libraries/product-page-guide.md
    subroutines:
      detection/business-model:
        libraries: []
      detection/business-scope:
        libraries: []
      detection/business-type:
        libraries: []
      detection/ecommerce-model:
        libraries: []
      mapping/buying-guides:
        libraries:
          - libraries/ecommerce-ia-guide.md
      mapping/commerce-pages:
        libraries:
          - libraries/ecommerce-ia-guide.md
      mapping/content-hub:
        libraries:
          - libraries/content-hub-guide.md
          - libraries/national-keyword-guide.md
      mapping/industry-verticals:
        libraries:
          - libraries/industry-page-guide.md
          - libraries/national-keyword-guide.md
      mapping/plb-locations:
        libraries:
          - libraries/location-page-guide.md
      mapping/product-catalog:
        libraries:
          - libraries/ecommerce-ia-guide.md
          - libraries/product-page-guide.md
      mapping/sab-service-areas:
        libraries:
          - libraries/geo-hierarchy-guide.md
      mapping/solution-hierarchy:
        libraries:
          - libraries/national-keyword-guide.md
      output/site-tree-diagram:
        libraries: []
      structure/url-design:
        libraries: []
      targeted/apply-change:
        libraries:
          - libraries/geo-hierarchy-guide.md
          - libraries/location-page-guide.md
          - libraries/content-hub-guide.md
          - libraries/national-keyword-guide.md
          - libraries/industry-page-guide.md
          - libraries/ecommerce-ia-guide.md
          - libraries/product-page-guide.md
produces:
  - key: ia_path
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/ia/[project].md"
    format: markdown
    description: "Information architecture document defining site structure and navigation"
routes:
  default:
    - detection/business-type
    - mapping/plb-locations
    - mapping/sab-service-areas
    - structure/url-design
    - output/site-tree-diagram
  ecommerce:
    - detection/business-scope
    - detection/ecommerce-model
    - mapping/product-catalog
    - mapping/commerce-pages
    - mapping/buying-guides
    - structure/url-design
    - output/site-tree-diagram
  national-brand:
    - detection/business-scope
    - detection/business-model
    - mapping/solution-hierarchy
    - mapping/industry-verticals
    - mapping/content-hub
    - structure/url-design
    - output/site-tree-diagram
  targeted:
    - targeted/apply-change
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-ia "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-ia "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-ia "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-ia "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-ia "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-ia "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-ia "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-ia "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-ia "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-ia "$ARGUMENTS" --page 10`


# Website Information Architecture

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `detection/business-model` | Classify business model within national scope to determine nav structure and page types. | Invoke after detection/business-scope returns `scope = NATIONAL`. | yes | business_description, revenue_model, customer_type, business_model, confidence | Returns: - `business_model`: "B2B" / "B2C" / "B2B2C" / "D2C" |
| `detection/business-scope` | Determine business scope for IA process routing: LOCAL vs NATIONAL vs ECOMMERCE, plus `has_ecommerce` flag. | Invoke before detection/business-type to determine which IA branch to follow. | yes | business_description, business_info.revenue_model, business_info.customer_type, business_info.delivery_model, business_info.geographic_focus | Returns: - `scope`: "LOCAL" / "NATIONAL" / "ECOMMERCE" |
| `detection/business-type` | Detect whether business is Physical Location (PLB) or Service Area (SAB) type. | Invoke after detection/business-scope returns `scope = LOCAL`. | yes | business_description, business_type, confidence, clarification_needed | Returns: - `business_type`: "PLB" or "SAB" |
| `detection/ecommerce-model` | Classify e-commerce model within ecommerce scope to determine catalog structure, page types, and navigation patterns. | Invoke after detection/business-scope returns `scope = ECOMMERCE`. This determines whether the IA follows B2C retail, DTC, marketplace, or B2B commerce patterns. | yes | business_description, product_type, seller_model, ecommerce_model, confidence | Returns: - `ecommerce_model`: "B2C" / "DTC" / "MARKETPLACE" / "B2B" |
| `mapping/buying-guides` | Plan content-commerce pages that drive organic traffic to products. | Invoke during ECOM-4 step of the e-commerce IA process. | yes | product_categories, top_products, competitor_content | Returns: - Content-commerce page list with URLs |
| `mapping/commerce-pages` | Define functional commerce pages for e-commerce IA. | Invoke during ECOM-3 step of the e-commerce IA process. | yes | catalog_size, has_accounts, has_wishlist, has_accounts = true, has_wishlist = true | Returns: - Complete list of functional pages with URLs |
| `mapping/content-hub` | Design pillar-spoke content hub architecture for topical authority, mapping core topics into pillar pages with supporting spoke articles. | Invoke for any national scope business that needs a content strategy for organic traffic. | yes | core_topics, keyword_research, business_model | Returns: - Content hub map with 3-5 pillars |
| `mapping/industry-verticals` | Build industry vertical pages for B2B national brands, mapping target industries to solutions, case studies, and keywords. | Invoke after detection/business-model confirms `business_model = B2B` within national scope. | yes | target_industries, solutions, case_studies | Returns: - Industry list (4-8 industries) |
| `mapping/plb-locations` | Map location structure and service hierarchy for Physical Location Businesses. | Invoke during PLB Branch (Steps PLB-1 through PLB-3) of arch-create-ia. | yes | headquarters_address, location_addresses, service_categories, services_per_location, competitive_services | Returns: - Location count and structure |
| `mapping/product-catalog` | Build product catalog taxonomy for e-commerce IA. | Invoke during ECOM-1 step of the e-commerce IA process. | yes | products, product_categories, catalog_size | Returns: - Catalog taxonomy tree (departments, categories, subcategories) |
| `mapping/sab-service-areas` | Map service areas and service hierarchy for Service Area Businesses. | Invoke during SAB Branch (Steps SAB-1 through SAB-4) of arch-create-ia. | yes | base_location, service_areas, service_categories, services_per_category, competitive_services | Returns: - Base location identified |
| `mapping/solution-hierarchy` | Build solution hierarchy for national brand IA, mapping solutions or products to personas, URLs, and cross-links. | Invoke after detection/business-model confirms `scope = NATIONAL` and business model is identified. | yes | solutions, target_personas, business_model | Returns: - Solution hierarchy (3-7 core solutions with optional sub-solutions) |
| `output/site-tree-diagram` | Build complete ASCII site tree diagram for IA deliverable. Supports all scopes. | Invoke during Common Steps (Step 4) of any IA process scope. | yes | pages, scope, business_type | Returns complete ASCII tree diagram string. |
| `structure/url-design` | Design URL hierarchy following SEO best practices and depth limits for all scopes. | Invoke during Common Steps (Step 3) of the IA process for any scope. | yes | pages, scope, business_type, max_depth, /locations/summit-nj/ | Returns: - Complete URL list |
| `targeted/apply-change` | Thin wrapper over the shared focused-change skeleton for existing IA artifact edits. | A bounded structural IA change is requested without rerunning discovery and mapping. | yes | ia_path | affected_files |

> **BLOCKING PREREQUISITE:** Before dispatching or local-planning, complete startup and handoff validation. Skipping causes silent data loss because handoff inputs and output paths will not be loaded.

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

When the resolved route carries entries, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.

When the resolved route carries no entries, local-plan from `handoff.objective` plus resolved inputs. Use the whole-skill default route when the objective asks for the full skill outcome, or choose the best-fit advertised subroutine or ordered subroutine set when the objective clearly names narrower work. Halt with `NEEDS_CLARIFICATION` only when no safe advertised route exists.

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["<subroutine-id>", ...]
  rationale: "<short string>"
```

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When the resolved route carries entries, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing. The Keyword Duplicate Check is never skipped on any route.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` and `handoff.outputs.*`
5. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### Step 0.5: Business Data Discovery — *Required so IA structure reflects real business offerings, goals, and customer segments*

If `business_data_path` is present in handoff inputs, discover relevant business data per [business-data-discovery.md](../_shared/business-data-discovery.md).

**Data categories for this skill:** `business`, `solutions`, `industries`, `goals`, `customers/testimonials`

Skip any categories already provided via explicit handoff inputs.

### Step 1: Input Validation (BLOCKING)

1. Check provided inputs (business name, type/scope, offerings, locations/areas)
2. If ANY input is MISSING: use `business_data_path` discovery results (see Step 0.5) and search previous deliverables
3. If STILL MISSING after search: `HALT: MISSING_INPUT: [list]`

### Step 2: Detect Scope and Route

Load `kit/quickref.md` for the decision tree, then:

1. **Detect scope** via `subroutines/detection/business-scope.md` → returns `{scope, has_ecommerce}`
2. **Load scope process kit:**

| Scope | has_ecommerce | Kit to Load |
|-------|--------------|-------------|
| LOCAL | false | `kit/process-local.md` |
| LOCAL | true | `kit/process-local.md` + `kit/process-ecommerce-addon.md` |
| NATIONAL | false | `kit/process-national.md` |
| NATIONAL | true | `kit/process-national.md` + `kit/process-ecommerce-addon.md` |
| ECOMMERCE | — | `kit/process-ecommerce.md` |

3. **Load scope-specific detection** (if needed by the process kit):
   - LOCAL → `detection/business-type` (PLB vs SAB)
   - NATIONAL → `detection/business-model` (B2B vs B2C)
   - ECOMMERCE → `detection/ecommerce-model`

### Step 3: Execute Process Kit

Follow the loaded process kit steps. Each kit contains its own step numbering, mapping subroutines, template assignment, and validation checklist.

Reference `kit/contracts.md` for template type registry, emoji legend, URL depth rules, and navigation ordering rules.

### Step 3.5: Assign pageType Classifications

Every page in the site tree must receive a `pageType` classification. This drives downstream composition strategy (how content maps to components).

**pageType values:**
- `CUSTOM` — Bespoke composition; each page gets its own composition JSON
- `SECONDARY` — Simple prose wrapper for pages such as legal and terms pages
- Named template types — Project-defined (e.g., `SERVICE`, `LOCATION`, `PRODUCT`, `CATEGORY`); share a template composition

**Classification rules:**
| Condition | pageType |
|-----------|----------|
| Homepage | `CUSTOM` |
| About page | `CUSTOM` |
| Pricing page | `CUSTOM` |
| 404 page | `CUSTOM` |
| Dynamic route pages (such as services, locations, products, categories, industries) | Named template type matching their TYPE column |
| Legal pages (privacy, terms) | `SECONDARY` |
| Contact page | `CUSTOM` (unless generic form-only → `SECONDARY`) |
| When uncertain | `CUSTOM` |

**Template type registry output:** For each named template pageType, document:
- Chrome requirements (header variant, footer variant, sidebar presence)
- Content area description (what content structure the template expects)

### Step 4: Write Deliverables

Use the appropriate architecture template from `kit/`:
- Local PLB: `kit/architecture-template-physical-location-business.md`
- Local SAB: `kit/architecture-template-service-area-business.md`
- National B2B: `kit/architecture-template-b2b.md`
- National B2C: `kit/architecture-template-b2c.md`
- E-commerce: `kit/architecture-template-ecommerce.md`

The site tree in the deliverable must use the 5-column format (see `kit/contracts.md`).

Write to `handoff.outputs.deliverable_path` and create navigation companion file.

### Final Step: Write Execution Log

Write log to `handoff.outputs.log_path`. Log must include: Summary, Deliverables Created, Decisions, Handoff Notes.

### Keyword Duplicate Check (BLOCKING, every route)

Runs on every route (`default`, `ecommerce`, `national-brand`, `targeted`) after the IA deliverable is written or edited:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts" <ia_path>
```

`<ia_path>` is the written IA file. On a non-zero exit, each `KEYWORD_DUPLICATE` line names a shared phrase and the routes holding it. Change the keyword in the IA so each URL keeps its own query (see `kit/contracts.md` Keyword Ownership), then run the check again. Repeat until it exits 0. Do not return DONE until it exits 0.

### Return Format (CC2.x Uniform)

```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include content samples, explanations, summaries, or next steps.

