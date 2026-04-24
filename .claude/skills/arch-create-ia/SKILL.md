---
name: arch-create-ia
description: |
  Designs website information architecture for any business scope: local (PLB/SAB), national (B2B/B2C), and e-commerce. Creates URL hierarchies, page taxonomy, and navigation structure. Detects scope automatically and loads appropriate process kit. Does NOT write page content — only defines structure.
version: "3.0.0"
_schema_version: "3.0.0"
model: opus
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: architecture

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"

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
      default_load: true
      purpose: Geographic hierarchy patterns (local SAB)
    - path: libraries/location-page-guide.md
      default_load: true
      purpose: Location page structure (local PLB)
    - path: libraries/content-hub-guide.md
      default_load: true
      purpose: Pillar-spoke methodology (national)
    - path: libraries/national-keyword-guide.md
      default_load: true
      purpose: Topical authority keywords (national)
    - path: libraries/industry-page-guide.md
      default_load: true
      purpose: Industry vertical structure (national B2B)
    - path: libraries/ecommerce-ia-guide.md
      default_load: true
      purpose: Product catalog IA patterns (ecommerce)
    - path: libraries/product-page-guide.md
      default_load: true
      purpose: Product page structure (ecommerce)

context_loading:
  mode: legacy_full
produces:
  - key: ia_path
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/ia/[project].md"
    format: markdown
    description: "Information architecture document defining site structure and navigation"
---

# Website Information Architecture

## Subroutines

| Subroutine | Description |
|------------|-------------|
| `detection/business-scope` | Detect LOCAL vs NATIONAL vs ECOMMERCE scope + has_ecommerce |
| `detection/business-type` | Detect PLB vs SAB (local scope) |
| `detection/business-model` | Detect B2B/B2C/B2B2C/D2C (national scope) |
| `detection/ecommerce-model` | Detect B2C/DTC/Marketplace/B2B (ecommerce scope) |
| `mapping/plb-locations` | Map location structure (local PLB) |
| `mapping/sab-service-areas` | Map service areas (local SAB) |
| `mapping/solution-hierarchy` | Map solutions/products (national) |
| `mapping/industry-verticals` | Map target industries (national B2B) |
| `mapping/content-hub` | Design pillar-spoke architecture (national) |
| `mapping/product-catalog` | Map product catalog structure (ecommerce) |
| `mapping/commerce-pages` | Map functional commerce pages (ecommerce) |
| `mapping/buying-guides` | Map buying guides and comparisons (ecommerce) |
| `structure/url-design` | Design URL hierarchy with depth limits (all scopes) |
| `output/site-tree-diagram` | Build ASCII site tree diagram (all scopes) |

> **BLOCKING PREREQUISITE:** Before dispatching, execute Step 0 and all Step 0.x steps in ## Process. Skipping causes silent data loss — handoff inputs and business assets will not be loaded.

**Subroutine Dispatcher:** When invoked with `subroutine: [partition]/[name]`, load and execute `subroutines/[partition]/[name].md`.

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When `subroutine` is present, dispatch only the requested subroutine after startup and skip unrelated post-dispatch sequencing.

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
- `SECONDARY` — Simple prose wrapper; legal pages, terms, etc.
- Named template types — Project-defined (e.g., `SERVICE`, `LOCATION`, `PRODUCT`, `CATEGORY`); share a template composition

**Classification rules:**
| Condition | pageType |
|-----------|----------|
| Homepage | `CUSTOM` |
| About page | `CUSTOM` |
| Pricing page | `CUSTOM` |
| 404 page | `CUSTOM` |
| Dynamic route pages (services, locations, products, categories, industries, etc.) | Named template type matching their TYPE column |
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

### Return Format (CC2.x Uniform)

```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include content samples, explanations, summaries, or next steps.

