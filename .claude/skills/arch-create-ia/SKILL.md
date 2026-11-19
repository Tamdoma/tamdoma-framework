---
name: arch-create-ia
description: |
  Designs website information architecture for local, national and e-commerce businesses from the head terms in phrases.yaml and the Google reads in the competition report. Marks every saved result, suggests head terms from real competitors' titles, lets scripts select merges, unread pages and geo pages, then writes the site tree, navigation, page plan and competitor marks, and checks the plan by script. Scope comes from the route and office type from business records. Does not write page content or page sections — this skill only defines site structure.
version: "4.0.0"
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
    - key: phrases_path
      type: path
      default: "/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml"
      description: "Head terms, page keys, homepage term and geo areas from arch-research-keywords"
    - key: competition_report_path
      type: path
      default: "/.spec/workspaces/[workspace]/deliverables/architecture/competition/report.yaml"
      description: "Current competition reads from arch-extract-competition-data; its folder is the competition dir"
  optional:
    - key: business_data_path
      type: path
      default: "/.spec/shared/business/"
      description: "Client business folder: facts/gbp-profiles.yaml, facts/market.yaml, facts/local.md, locations/"
    - key: business_model
      type: enum
      values: [B2B, B2C, B2B2C, D2C]
      description: "Business model for national scope (read from facts/market.yaml)"
    - key: ecommerce_model
      type: enum
      values: [B2C, DTC, MARKETPLACE, B2B]
      description: "E-commerce model for ecommerce scope (read from facts/market.yaml)"
    - key: category_hub_pages
      type: boolean
      default: false
      description: "Whether to create dedicated category hub pages (local scope)"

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
      purpose: Geographic hierarchy patterns (local geo pages)
    - path: libraries/location-page-guide.md
      purpose: Office landing page structure (local)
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
      detection/competitors:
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
      mapping/local-pages:
        libraries:
          - libraries/location-page-guide.md
          - libraries/geo-hierarchy-guide.md
      mapping/product-catalog:
        libraries:
          - libraries/ecommerce-ia-guide.md
          - libraries/product-page-guide.md
      mapping/solution-hierarchy:
        libraries:
          - libraries/national-keyword-guide.md
      mapping/title-suggestions:
        libraries: []
      output/site-tree-diagram:
        libraries: []
      structure/url-design:
        libraries: []
      targeted/apply-change:
        libraries: []
produces:
  - key: ia_path
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/ia/[project].md"
    format: markdown
    description: "Information architecture document defining site structure and navigation"
  - key: navigation_path
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/ia/navigation.md"
    format: markdown
    description: "Primary, utility and footer navigation for the IA routes"
  - key: page_plan_path
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/ia/page-plan.yaml"
    format: yaml
    description: "One entry per tree route with page role, page keys, services, reads, offices, locks and geo area"
  - key: competitor_marks_path
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/ia/competitors.yaml"
    format: yaml
    description: "One class per saved result position of every current competition read"
routes:
  default:
    - detection/competitors
    - mapping/title-suggestions
    - mapping/local-pages
    - structure/url-design
    - output/site-tree-diagram
  national-brand:
    - detection/competitors
    - mapping/title-suggestions
    - detection/business-model
    - mapping/solution-hierarchy
    - mapping/industry-verticals
    - mapping/content-hub
    - structure/url-design
    - output/site-tree-diagram
  ecommerce:
    - detection/competitors
    - mapping/title-suggestions
    - detection/ecommerce-model
    - mapping/product-catalog
    - mapping/commerce-pages
    - mapping/buying-guides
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

| id | purpose | use when | multi-fit |
|---|---|---|---|
| `detection/business-model` | Read the recorded business model for national scope; it sets nav structure and page types. | `national-brand` route, after `mapping/title-suggestions`. | yes |
| `detection/competitors` | Mark every saved result of every current competition read with one class. | First on `default`, `national-brand` and `ecommerce`. | yes |
| `detection/ecommerce-model` | Read the recorded e-commerce model; it sets catalog structure, page types, and navigation patterns. | `ecommerce` route, after `mapping/title-suggestions`. | yes |
| `mapping/buying-guides` | Plan content-commerce pages that drive organic traffic to products. | `ecommerce` route, after `mapping/commerce-pages`. | yes |
| `mapping/commerce-pages` | Define functional commerce pages for e-commerce IA. | `ecommerce` route, after `mapping/product-catalog`. | yes |
| `mapping/content-hub` | Design pillar-spoke content hub architecture; a hub exists only with at least one article. | `national-brand` route, after `mapping/industry-verticals`. | yes |
| `mapping/industry-verticals` | Build industry vertical pages for B2B national brands, mapping target industries to solutions, case studies, and keywords. | `national-brand` route when `business_model = B2B`. | yes |
| `mapping/local-pages` | Plan office landing pages, city service pages, service hubs and geo pages from offices, phrases and the selection. | `default` route, after `mapping/title-suggestions`. | yes |
| `mapping/product-catalog` | Build product catalog taxonomy for e-commerce IA. | `ecommerce` route, after `detection/ecommerce-model`. | yes |
| `mapping/solution-hierarchy` | Build solution hierarchy for national brand IA, mapping solutions or products to URLs and cross-links. | `national-brand` route, after `detection/business-model`. | yes |
| `mapping/title-suggestions` | Suggest head terms for due services from real competitors' page-1 titles. | After `detection/competitors` on `default`, `national-brand` and `ecommerce`. | yes |
| `output/site-tree-diagram` | Build the ASCII site tree and the matching page plan entries. Supports all scopes. | Last on every full route. | yes |
| `structure/url-design` | Design URLs following the URL Rule and SEO slug practice for all scopes. | Every full route, after the mapping subroutines. | yes |
| `targeted/apply-change` | Thin wrapper over the shared focused-change skeleton for existing IA artifact edits, including an accepted title suggestion and the first article. | A bounded structural IA change is requested without rerunning discovery and mapping. | yes |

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

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When the resolved route carries entries, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing. The Keyword Duplicate Check, the Page Identity Stamp and the Page Plan Check are never skipped on any route.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` and `handoff.outputs.*`
5. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### Step 0.5: Business Data Discovery — *Required so IA structure reflects real business offerings, goals, and customer segments*

Discover relevant business data under `business_data_path` per [business-data-discovery.md](../_shared/business-data-discovery.md).

**Data categories for this skill:** `business`, `solutions`, `industries`, `goals`

Skip any categories already provided via explicit handoff inputs.

### Step 1: Input Validation (BLOCKING)

1. **Scope comes from the route:** `default` is local, `national-brand` is national, `ecommerce` is e-commerce. On `targeted` it comes from the IA frontmatter.
2. **Required files:**
   - `phrases_path` and `competition_report_path` exist, else `HALT: MISSING_INPUT: [list]`.
   - Local: `facts/gbp-profiles.yaml` under `business_data_path`. Each office's `office_type` comes from it.
   - National and e-commerce: `facts/market.yaml` under `business_data_path`.
   - A missing required record: `HALT: MISSING_BUSINESS_DATA: <file>`. The orchestrator's halt runbook adds it through `admin-add-business-records` and reruns this phase.
3. **Load the route's checklist kit** per `kit/quickref.md` Process Kit per Route.

### Step 2: Execute Route

Run the route's subroutines in order. Reference `kit/contracts.md` for the type legend, URL Rule, keyword cells, page plan, frontmatter and navigation ordering rules.

### Step 3: Assign pageType Classifications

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
| Dynamic route pages (such as services, locations, geo areas, products, categories, industries) | Named template type matching their TYPE column |
| Legal pages (privacy, terms) | `SECONDARY` |
| Contact page | `CUSTOM` (unless generic form-only → `SECONDARY`) |
| When uncertain | `CUSTOM` |

### Step 4: Write Deliverables

Write five files in `handoff.outputs.deliverable_dir` (`/.spec/workspaces/[workspace]/deliverables/architecture/ia/`). Use these names everywhere:

| File | Holds |
|------|-------|
| `[project].md` (`ia_path`) | The IA document with the scope template's sections only (Legend, Page Hierarchy, the scope's maps, Handoff Notes). No page summary or page count table, no page details and no page sections; wireframing owns sections |
| `navigation.md` (`navigation_path`) | Primary, utility and `## Footer Navigation` entries, per Navigation Output Contract in `kit/contracts.md` |
| `page-plan.yaml` (`page_plan_path`) | One entry per tree row, per Page Plan in `kit/contracts.md` |
| `competitors.yaml` (`competitor_marks_path`) | Marks from `detection/competitors` |
| `suggestions.yaml` | Suggestions from `mapping/title-suggestions` (not declared in `produces`) |

Scope templates in `kit/`:
- Local: `kit/architecture-template-physical-location-business.md` when frontmatter `business-type` is `PLB`, `kit/architecture-template-service-area-business.md` when `SAB`. The tree shape comes from `mapping/local-pages`, not from the template.
- National B2B: `kit/architecture-template-b2b.md`
- National B2C, B2B2C, D2C: `kit/architecture-template-b2c.md`
- E-commerce: `kit/architecture-template-ecommerce.md`

The site tree must use the 5-column format in `kit/contracts.md`. The page plan follows the `plan-pages.ts` selection.

### Keyword Duplicate Check (BLOCKING, every route)

Run this check after writing or editing the IA and before stamping the plan:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts" <ia_path>
```

`<ia_path>` is the written IA file. Each `KEYWORD_DUPLICATE` line names a shared phrase and its routes. Change the keyword in the IA so each URL keeps its own query (see `kit/contracts.md` Keyword Ownership), then rerun the check. Once it exits 0, stamp the final tree into the plan.

### Page Identity Stamp (BLOCKING, every route)

Runs on every route (`default`, `ecommerce`, `national-brand`, `targeted`) after the Keyword Duplicate Check passes and before the Page Plan Check:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts" --ia <[project].md> --plan <page-plan.yaml> --phrases <phrases>
```

`<phrases>` is `phrases_path`. It copies `name`, `type`, `page_type`, `keyword` and `tree_parent` from each `## Page Hierarchy` row into its `page-plan.yaml` entry, and writes `borrows` on each `geo_area` and `geo_service` entry (see Page Plan in `kit/contracts.md`). Exit 0 prints `STAMPED <n> entries <plan>`. Exit 1 prints `stamp-page-plan: <CODE>: <detail>`: fix the tree for `IA_TREE_INVALID`, or the plan route for `STAMP_ROUTE_UNKNOWN` and `PAGE_PLAN_INVALID`, or the entry's `office`, `services` or its lender's `pages` for `BORROW_UNKNOWN`, and rerun. Exit 2 (usage): `HALT: <CODE>: <detail>`. Rerun the stamp after every tree or plan edit. Do not return DONE until it exits 0.

### Page Plan Check (BLOCKING, every route)

Runs on every route (`default`, `ecommerce`, `national-brand`, `targeted`) after the deliverables are written or edited. Paths are the handoff values: `<phrases>` is `phrases_path`, `<competition>` is the folder of `competition_report_path`, `<business>` is `business_data_path`, the rest are the files written in Step 4.

1. Selection:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-create-ia/scripts/plan-pages.ts" --phrases <phrases> --competition <competition> --marks <competitors.yaml> --business <business> [--suggestions <suggestions.yaml>]
```

Prints the selection YAML on stdout: `pairs` (merge, keep or model per service pair, with the reason), `unread`, `thin`, `geo_pages`, `geo_refused`, `suggestions_due`, and on the local route `main_keywords`, `cells` and `geo_cells` (Keyword Cells in `kit/contracts.md`). Exit 1 prints `<CODE>: <detail>`: fix the named input you wrote (`MARKS_INVALID`, `SUGGESTIONS_INVALID`) and rerun. Any other code, and exit 2 (usage): `HALT: <CODE>: <detail>`.

2. Plan check:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-create-ia/scripts/check-page-plan.ts" --ia <[project].md> --plan <page-plan.yaml> --nav <navigation.md> --phrases <phrases> --competition <competition> --marks <competitors.yaml> --business <business>
```

Exit 1 prints one `<CODE> <detail>` line per problem. Codes: `PAGE_PLAN_INVALID`, `ROUTE_UNPLANNED`, `PLAN_ROUTE_UNKNOWN`, `PLACEHOLDER_ROUTE`, `PAGE_KEY_UNKNOWN`, `PAGE_UNCOVERED`, `PAGE_TWICE`, `SERVICES_MISMATCH`, `READS_MISMATCH`, `ROLE_MISSING`, `ROLE_TYPE_MISMATCH`, `IDENTITY_MISMATCH`, `PARENT_INVALID`, `LOCK_MISMATCH`, `OFFICE_TYPE_MISMATCH`, `MERGE_MISSING`, `MERGE_REFUSED`, `GEO_MISMATCH`, `GEO_ROUTE`, `GEO_SERVICE_AREA`, `ROUTE_TWICE`, `BORROWS_MISMATCH`, `HUB_WITHOUT_ARTICLE`, `FRONTMATTER_MISMATCH`, `UNMAPPED_IA_PAGE`, `MARKS_INVALID`, `IA_TREE_INVALID`. On `IDENTITY_MISMATCH` or `BORROWS_MISMATCH`, rerun the Page Identity Stamp.

Fix the deliverable and repeat the checks until both commands exit 0. After any tree or plan edit, run the Keyword Duplicate Check and Page Identity Stamp again before the Page Plan Check. Return DONE only once all three steps pass on the final files.

### Final Step: Write Execution Log

Write log to `handoff.outputs.log_path`. Log must include: Summary, Deliverables Created, and Handoff Notes with two headings, `### Decisions` and `### Open`. The same two headings close the IA document.

**Decisions:**
- Every merge with its reason, naming both services. A `model` pair holds your decision and its reason.
- The homepage/offering keyword choice, when the homepage term is also an offering's query.
- Every kept live URL.

**Open:**
- Every unread page with its reason.
- Every title suggestion with its source titles and volume.
- Every geo page with its area, parent office and fact count. Geo pages have no volume.
- Every refused area with its reason.
- Every page not planned because a recorded fact contradicts it.

The `information-architecture` checkpoint shows six items from these notes: keyword groups, the page list, merges with reasons, title suggestions, geo pages, and areas with no fact. There is no stop before the reads.

### Return Format (CC2.x Uniform)

```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include content samples, explanations, summaries, or next steps.
