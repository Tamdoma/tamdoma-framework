---
name: write-content
version: "4.0.0"
_schema_version: "3.0.1"
description: Writes website copy for any business scope — local (PLB/SAB), national (B2B/B2C), and e-commerce. Creates service pages, location pages, solution pages, industry pages, product pages, category pages, buying guides, comparison pages, and all standard pages (homepage, about, contact, legal). Does NOT create website structure, URL hierarchy, or information architecture — only writes text content.
model: claude-sonnet-5-5
effort: high
tools: Read, Write, Glob, Grep, Bash, WebSearch
output-type: artifact
# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash, WebSearch]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
workspace: writing

# Input Manifest (handoff.inputs.* contract)
inputs:
  required:
    - key: output_path
      type: path
      description: "Where to write deliverables"
    - key: ia_path
      type: path
      description: "Path to IA deliverable (provides structure and page taxonomy)"
    - key: wireframes_path
      type: path
      description: "Path to wireframe deliverables directory (provides canonical section names and order per template type)"
  optional:
    - key: business_name
      type: string
      description: "Business name (can be derived from IA)"
    - key: business_type
      type: enum
      values: [PLB, SAB, B2B, B2C, ECOMMERCE]
      description: "Business type (PLB/SAB for local, B2B/B2C for national, ECOMMERCE for e-commerce)"
    - key: business_scope
      type: enum
      values: [LOCAL, NATIONAL, ECOMMERCE]
      description: "Business scope (auto-detected from business_type if absent)"
    - key: has_ecommerce
      type: boolean
      description: "True if business has ecommerce addon pages (product, category, etc.)"
    - key: brand_voice_path
      type: path
      description: "Path to brand voice guidelines file"
      embed_as: "inputs.voice"  # Hook checks unit spec has this field populated
    - key: unit_spec_path
      type: path
      description: "Path to unit spec YAML (for unit execution mode)"
  variants:
    - when:
        subroutines: ["units/service-page"]
      required:
        - key: unit_spec_path
          type: path
          description: "Unit spec YAML for the specific page"
        - key: manifest_path
          type: path
          description: "Path to manifest.yaml for status tracking"
        - key: unit_id
          type: string
          description: "Unit identifier matching manifest entry"
    - when:
        subroutines: ["units/location-page"]
      required:
        - key: unit_spec_path
          type: path
          description: "Unit spec YAML for the specific page"
        - key: manifest_path
          type: path
          description: "Path to manifest.yaml for status tracking"
        - key: unit_id
          type: string
          description: "Unit identifier matching manifest entry"
    - when:
        subroutines: ["units/core-homepage"]
      required:
        - key: unit_spec_path
          type: path
          description: "Unit spec YAML for the specific page"
        - key: manifest_path
          type: path
          description: "Path to manifest.yaml for status tracking"
        - key: unit_id
          type: string
          description: "Unit identifier matching manifest entry"
    - when:
        subroutines: ["units/core-about"]
      required:
        - key: unit_spec_path
          type: path
          description: "Unit spec YAML for the specific page"
        - key: manifest_path
          type: path
          description: "Path to manifest.yaml for status tracking"
        - key: unit_id
          type: string
          description: "Unit identifier matching manifest entry"
    - when:
        subroutines: ["units/core-contact"]
      required:
        - key: unit_spec_path
          type: path
          description: "Unit spec YAML for the specific page"
        - key: manifest_path
          type: path
          description: "Path to manifest.yaml for status tracking"
        - key: unit_id
          type: string
          description: "Unit identifier matching manifest entry"
    - when:
        subroutines: ["units/legal-page"]
      required:
        - key: unit_spec_path
          type: path
          description: "Unit spec YAML for the specific page"
        - key: manifest_path
          type: path
          description: "Path to manifest.yaml for status tracking"
        - key: unit_id
          type: string
          description: "Unit identifier matching manifest entry"
kit:
  quickref: kit/quickref.md
  contracts: kit/contracts.md
  templates: kit/templates.md
libraries:
  required:
    - { path: libraries/seo-conversion-blueprint.md }
    - { path: ../_shared/libraries/humanizer-contract/INDEX.md }
    - { path: libraries/humanizer-seo-reconciliation.md }
  optional:
    - libraries/press-release/INDEX.md
context_loading:
  mode: conditional
  always: { libraries: [] }
  targets:
    full: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
    subroutines:
      conversion/cta-vectorization: { libraries: [libraries/seo-conversion-blueprint.md] }
      finalize/sync-manifest: { libraries: [] }
      prep/extract-unit-specs: { libraries: [] }
      prep/init-manifest: { libraries: [] }
      research/competitor-analysis: { libraries: [] }
      research/entity-extraction: { libraries: [libraries/seo-conversion-blueprint.md] }
      research/page-section-intelligence: { libraries: [libraries/seo-conversion-blueprint.md] }
      seo/blueprint-application: { libraries: [libraries/seo-conversion-blueprint.md] }
      structure/paragraph-validation: { libraries: [libraries/seo-conversion-blueprint.md] }
      targeted/apply-change: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      targeted/missing-sections: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      targeted/rendered-review: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      targeted/violations: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      units/buying-guide: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      units/case-study-page: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      units/category-page: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      units/commerce-functional: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      units/comparison-page: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      units/core-about: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      units/core-contact: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      units/core-homepage: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      units/core-pricing: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      units/industry-page: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      units/legal-page: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      units/location-page: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      units/product-page: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      units/resource-page: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      units/service-page: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
      units/solution-page: { libraries: [libraries/seo-conversion-blueprint.md, ../_shared/libraries/humanizer-contract/INDEX.md, libraries/humanizer-seo-reconciliation.md] }
unit_execution:
  spec_path_pattern: "/.spec/workspaces/[workspace]/context/writing/[project]/unit-specs/"
  manifest_path_pattern: "[output_path]/manifest.yaml"
  subroutine_path: "write-batch"
  batching:
    # batch_count derives from parallel_max
    units_per_agent_per_round: 8  # Context window safety limit per round
  allowed_prep:
    - "prep/extract-unit-specs"
    - "prep/init-manifest"

# PE2: Parallel Execution Flags
parallelizable: true
parallel_dimension: pages
parallel_max: 5  # concurrency only, equals the worker's slot-group capacity in batch-slot-pool.json
output_structure: per-page
output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/[content-type]-pages/[slug].md"
shared_inputs:
  - business_name
  - business_type
  - services
  - locations
  - brand_voice_path
  - ia_path
unique_inputs:
  - unit_spec_path
parallel_notes: |
  Each page is an independent artifact with no shared state.
  Multiple pages can be written concurrently with shared context.
  Recommended: 5 pages per wave for optimal performance.
routes:
  default: [research/page-section-intelligence, prep/extract-unit-specs, prep/init-manifest, research/competitor-analysis, research/entity-extraction, seo/blueprint-application, structure/paragraph-validation, conversion/cta-vectorization]
  prep: [prep/extract-unit-specs, prep/init-manifest]
  finalize: [finalize/sync-manifest]
  apply-change: [targeted/apply-change]
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-content "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-content "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-content "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-content "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-content "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-content "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-content "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-content "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-content "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-content "$ARGUMENTS" --page 10`

# Write Content

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `conversion/cta-vectorization` | Transform generic CTAs into SEO-optimized, vectorized versions that include service and location keywords. | Invoke during Step 4 (Apply Draft-Time Writing Contracts) of write-content, for every CTA in the content. | yes | cta_text, service, location, business_name | Returns transformed CTA: original: "Contact us today" |
| `finalize/sync-manifest` | Reconcile `manifest.yaml` unit statuses against files actually written to disk. | Finalize phase of write-content, after all parallel unit writers finish. | yes | manifest_path | Updated manifest.yaml with per-unit status counts |
| `prep/extract-unit-specs` | Transforms IA deliverable and business data into deterministic YAML unit spec files. Each spec defines one... | Prep phase of content writing execution - Before spawning parallel page writer Tasks | yes | ia_path, business_data_path, spec_output_path, output_path, meta_mapping_path | Unit spec files at `[spec_output_path]/[unit_id].yaml` - Internal links map at `[spec_output_path]/internal... |
| `prep/init-manifest` | Creates the `manifest.yaml` file that tracks page completion status. Enables verification, progress trackin... | After `prep/extract-unit-specs` completes - Before spawning parallel page writer Tasks | yes | spec_path, output_path, project, batch_assignments_path, manifest | Manifest file at `[output_path]/manifest.yaml` - Output directories created |
| `research/competitor-analysis` | Research target word counts by analyzing competitor content. Uses WebSearch to find organic results and cal... | Invoke during Step 3 (Dispatch) of write-content, after `prep/init-manifest` and before writing content. | yes | pages_to_write, locations, services, keywords, competitor_urls | Returns word count targets per page type: word_count_targets: |
| `research/entity-extraction` | Extract geographical and topical entity vectors from location and service data. Builds the semantic vocabul... | Invoke during Step 3 (Dispatch) of write-content, after `research/competitor-analysis` and before writing content. | yes | locations, services, user_files_path | Returns entity vector maps: geographical_vectors: |
| `research/page-section-intelligence` | Research competitive landscape, integrate domain knowledge from `/.spec/shared/business/`, and apply expert... | Invoke during Step 0.7 of write-content, after Business Data Discovery (Step 0.5) and before Input Validati... | yes | business_type, page_types, ia_pages, business_data_path, industry | Write `_content-research.yaml` to the content output directory: research_status: complete / degraded / doma... |
| `seo/blueprint-application` | Apply the 12 SEO conversion principles from the blueprint during content writing. Ensures every section dem... | Invoke during Step 4a (Apply SEO Blueprint) of write-content, while writing each section. | yes | section_content, business_name, geographical_vectors, topical_vectors | Returns: - Written content with principles applied |
| `structure/paragraph-validation` | Enforce paragraph structure patterns for readability and token proximity. Validates sentence length, paragr... | Invoke during the Paragraph Validation Pass step of each unit writer subroutine, after content co... | yes | content, fix_mode | Returns validation report: validation_result: PASS / FAIL |
| `targeted/apply-change` | Thin wrapper over the shared focused-change skeleton for existing website-copy artifact edits. | A bounded copy change is requested without rerunning unit extraction, page writing, or batch execution. | yes | content_path | affected_files |
| `targeted/missing-sections` | Repair a written page that a gate flagged for missing spec sections; changes only the flagged parts. | A repair unit carries `repair.kind: missing_sections`. | yes | path, spec_path, output_path, repair | repaired artifact at output_path |
| `targeted/violations` | Repair a written page that a gate flagged for contract violations; changes only the flagged parts. | A repair unit carries `repair.kind: violations`. | yes | path, spec_path, output_path, repair | repaired artifact at output_path |
| `targeted/rendered-review` | Repair written content that the rendered review flagged for flattened structure or a missing action; changes only the flagged parts. | A repair unit carries `repair.kind: rendered_review`. | yes | path, spec_path, output_path, repair | repaired artifact at output_path |
| `units/buying-guide` | Writes a single buying guide page ("Best X for Y" or "How to choose X") based on a pre-generated unit spec.... | Unit dispatch through `write-batch` work.items with `unit_type: buying-guide` - Unit spec has `unit_type: buying-guide` | yes | unit_spec_path, output_path, manifest_path, unit_id, route | Page file at `[output_path]/buying-guides/[unit_id].md` - Updated manifest entry (direct dispatch only) |
| `units/case-study-page` | Writes a single customer case study page based on a pre-generated unit spec. Follows the challenge-solution... | Unit dispatch through `write-batch` work.items with `unit_type: case-study-page` - Unit spec has `unit_type: case-study-page` | yes | unit_spec_path, output_path, manifest_path, unit_id, route | Page file at `[output_path]/case-study-pages/[unit_id].md` - Updated manifest entry (direct dispatch only) |
| `units/category-page` | Writes a single product category page based on a pre-generated unit spec. Produces one markdown file with a... | Unit dispatch through `write-batch` work.items with `unit_type: category-page` - Unit spec has `unit_type: category-page` | yes | unit_spec_path, output_path, manifest_path, unit_id, route | Page file at `[output_path]/category-pages/[unit_id].md` - Updated manifest entry (direct dispatch only) |
| `units/commerce-functional` | Writes micro-copy and supporting content for functional commerce pages based on a pre-generated unit spec.... | Unit dispatch through `write-batch` work.items with `unit_type: commerce-functional` - Unit spec has `unit_type: commerce-f... | yes | unit_spec_path, output_path, manifest_path, unit_id, route | Page file at `[output_path]/commerce-functional/[unit_id].md` - Updated manifest entry (direct dispatch only) |
| `units/comparison-page` | Writes a single product comparison page based on a pre-generated unit spec. Produces one markdown file with... | Unit dispatch through `write-batch` work.items with `unit_type: comparison-page` - Unit spec has `unit_type: comparison-page` | yes | unit_spec_path, output_path, manifest_path, unit_id, route | Page file at `[output_path]/comparison-pages/[unit_id].md` - Updated manifest entry (direct dispatch only) |
| `units/core-about` | Writes the about page with company story, team background, and trust-building content. --- |  | yes | unit_id, inputs.seo.title, inputs.seo.description, inputs.business.name, inputs.business.usps | `[output_path]/core-pages/about.md` - Updated manifest (direct dispatch only) |
| `units/core-contact` | Writes the contact page with contact methods, business hours, and service area information. --- |  | yes | unit_id, inputs.seo.title, inputs.seo.description, inputs.business.name, inputs.sections | `[output_path]/core-pages/contact.md` - Updated manifest (direct dispatch only) |
| `units/core-homepage` | Writes the homepage with brand-first messaging, service overview, and primary conversion paths. --- |  | yes | unit_id, inputs.seo.title, inputs.seo.description, inputs.business.name, inputs.business.usps | `[output_path]/core-pages/homepage.md` - Updated manifest (direct dispatch only) |
| `units/core-pricing` | Writes a pricing page with tier comparison, feature matrix, and conversion-focused content. Prioritizes cla... | Unit dispatch through `write-batch` work.items with `unit_type: core-pricing` - Unit spec has `unit_type: core-pricing` | yes | unit_spec_path, output_path, manifest_path, unit_id, route | Page file at `[output_path]/pricing-pages/pricing.md` - Updated manifest entry (direct dispatch only) |
| `units/industry-page` | Writes a single industry vertical page based on a pre-generated unit spec. Targets "[solution] for [industr... | Unit dispatch through `write-batch` work.items with `unit_type: industry-page` - Unit spec has `unit_type: industry-page` | yes | unit_spec_path, output_path, manifest_path, unit_id, route | Page file at `[output_path]/industry-pages/[unit_id].md` - Updated manifest entry (direct dispatch only) |
| `units/legal-page` | Writes legal pages with standard legal content customized for the business. --- |  | yes | unit_id, inputs.seo.title, inputs.business.name, inputs.business_address, inputs.contact_email | `[output_path]/legal-pages/[unit_id].md` - Updated manifest (direct dispatch only) |
| `units/location-page` | Writes a single location page based on a pre-generated unit spec. Emphasizes geographical entity vectors, l... | Unit dispatch through `write-batch` work.items with `unit_type: location-page` - Unit spec has `unit_type: location-page` | yes | unit_spec_path, output_path, manifest_path, unit_id, route | Page file at `[output_path]/location-pages/[unit_id].md` - Updated manifest entry (direct dispatch only) |
| `units/product-page` | Writes a single product page based on a pre-generated unit spec. Produces one markdown file with compelling... | Unit dispatch through `write-batch` work.items with `unit_type: product-page` - Unit spec has `unit_type: product-page` | yes | unit_spec_path, output_path, manifest_path, unit_id, route | Page file at `[output_path]/product-pages/[unit_id].md` - Updated manifest entry (direct dispatch only) |
| `units/resource-page` | Writes a single resource page (pillar or spoke article) based on a pre-generated unit spec. Produces one ma... | Unit dispatch through `write-batch` work.items with `unit_type: resource-page` - Unit spec has `unit_type: resource-page` | yes | unit_spec_path, output_path, manifest_path, unit_id, route | Page file at `[output_path]/resource-pages/[unit_id].md` - Updated manifest entry (direct dispatch only) |
| `units/service-page` | Writes a single service page based on a pre-generated unit spec. Produces one markdown file with all requir... | Unit dispatch through `write-batch` work.items with `unit_type: service-page` - Unit spec has `unit_type: service-page` | yes | unit_spec_path, output_path, manifest_path, unit_id, route | Page file at `[output_path]/service-pages/[unit_id].md` - Updated manifest entry (direct dispatch only) |
| `units/solution-page` | Writes a single solution/product page for a national brand based on a pre-generated unit spec. Produces one... | Unit dispatch through `write-batch` work.items with `unit_type: solution-page` - Unit spec has `unit_type: solution-page` | yes | unit_spec_path, output_path, manifest_path, unit_id, route | Page file at `[output_path]/solution-pages/[unit_id].md` - Updated manifest entry (direct dispatch only) |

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

## Purpose

Creates ready-to-use markdown website copy for any business scope — local (PLB/SAB), national (B2B/B2C), and e-commerce — optimizing for both topical entity vectors (services, expertise) and geographical entity vectors (locations, service areas) where the scope calls for them. Produces content that ranks in search while converting visitors through emotionally resonant copy.

## Scaling

**Parallelizable:** Yes | **Max Concurrent:** 5 | **Threshold:** 10+ pages mandatory parallel

## When This Skill Is Used

Orchestrator spawns write-agent with this skill when:
- Creating website copy for a business in any supported scope
- Writing location-specific service pages
- Developing page content from an information architecture

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When the resolved route carries entries, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing.

If the resolved route carries no entries, local-plan from the objective and resolved inputs before choosing an advertised writing route.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths:
   - `handoff.outputs.log_path` (required)
   - `handoff.outputs.deliverable_path` (single-file output) OR
   - `handoff.outputs.deliverable_dir` (batch/multi-file output with `work.items`)
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### Step 0.5: Business Data Discovery — *Required so written content uses real business voice, testimonials, and service details instead of generic copy*

Steps 0.5 and 0.7 run for prep and whole-skill routes only. A `write-batch` worker dispatch skips both: the unit specs already carry the business data and section structure, and the writer must not read `business_data_path`.

For in-scope content types (`homepage`, `about`, `service-page`, `location-page`, `solution-page`, `industry-page`, `case-study-page`, `resource-page`), `business_data_path` is mandatory. HALT with `MISSING_BUSINESS_DATA` when the handoff omits it.

Discover relevant business data per [business-data-discovery.md](../_shared/business-data-discovery.md).

**Data categories for this skill:** `business`, `team`, `solutions`, `industries`, `customers/testimonials`, `brand/voice`

For in-scope content types, `business` and `team` are mandatory discovery categories. HALT with `MISSING_BUSINESS_DATA: business` or `MISSING_BUSINESS_DATA: team` when either category has zero hits. This override is local to `write-content`; the shared discovery default remains sparse-folder tolerant.

Skip any categories already provided via explicit handoff inputs.

### Step 0.7: Page Section Intelligence — *Research-informed content structure*

Execute `research/page-section-intelligence` subroutine to produce `_content-research.yaml`.

**Input:** page types from IA, user data path, business type, industry.
**Output:** `_content-research.yaml` at the output directory — consumed by unit writers as optional context for research-informed section structure and content depth.

This step uses WebSearch plus `connectors/browser-automation` for competitive analysis. If external research fails, the subroutine degrades gracefully to domain-only mode (user data + expert methodology).

### 1. Input Validation (BLOCKING)

Verify required inputs exist. HALT if missing: "HALT: MISSING_INPUT: [list]"

### 2. Load Kit Context

Load `kit/quickref.md` (default context). Required write-time libraries are injected at spawn time:
- `libraries/seo-conversion-blueprint.md`
- `../_shared/libraries/humanizer-contract/INDEX.md`
- `libraries/humanizer-seo-reconciliation.md`

### 3. Dispatch Based on Subroutine

**If prep phase:**
- `prep/extract-unit-specs` → Generate unit spec YAMLs from IA
- `prep/init-manifest` → Initialize manifest with pending units

**If unit execution:**
- `write-batch` routes each unit in `work.items` to `units/[unit-type]` and writes one page per unit
- The writer never touches the manifest. After the round the orchestrator runs `bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest_path>`, which marks a unit complete from the recorded unit outcome and pending otherwise

### 4. Apply Draft-Time Writing Contracts

Compose under the SEO blueprint and humanizer contract at draft time. Use `libraries/humanizer-seo-reconciliation.md` for the narrow SEO/humanizer conflict carve-outs.

#### 4a: Apply SEO Blueprint

All content applies 12 principles from `libraries/seo-conversion-blueprint.md`:
1. Context Injection & Simulated Specificity
2. Vector Space & Semantic Clustering
3. SPO Integrity
4. Trojan Horse Strategy
5. Entity Anchoring
6. Russian Doll Logic
7. Information Gain & Density
8. Citation Nugget
9. Double Duty Rule
10. Conversion Pattern Integration
11. Technical Hygiene
12. Paragraph Structure & Readability

#### 4b: Apply Humanizer Contract

All content applies pass-1 and pass-2 rule IDs from `../_shared/libraries/humanizer-contract/INDEX.md`:
1. `chatbot-artifacts`
2. `knowledge-cutoff`
3. `em-dash`
4. `banned-words`
5. `formulaic-sentences`
6. `promotional-tone`
7. `vague-attribution`
8. `hedging`
9. `formatting-tells`
10. `filler-substitutions`
11. `voice-and-rhythm`

Evidence table required in every page output.

### 5. Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Return log path: `Log: [handoff.outputs.log_path]`

### Return Format (CC2.x Uniform)

Return exactly this format:
```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include:
- Content samples or excerpts
- Explanations or summaries
- Next steps or chaining instructions

The orchestrator reads the log file for details. Keep the return minimal.

## Output

### Structure

```
[output_path]/
|-- manifest.yaml              # Unit inventory (REQUIRED)
|-- service-pages/[slug].md    # Local
|-- location-pages/[slug].md   # Local
|-- solution-pages/[slug].md   # National
|-- industry-pages/[slug].md   # National
|-- resource-pages/[slug].md   # National
|-- case-study-pages/[slug].md # National
|-- product-pages/[slug].md    # E-commerce
|-- category-pages/[slug].md   # E-commerce
|-- buying-guides/[slug].md    # E-commerce
|-- comparison-pages/[slug].md # E-commerce
|-- commerce-functional/[slug].md # E-commerce
|-- core-pages/[slug].md       # All scopes
`-- legal-pages/[slug].md      # All scopes
```

### Manifest Format

See `kit/contracts.md` for schema.

### Page Format

See `kit/templates.md` for skeletons. Every page includes:
- YAML frontmatter with page_type, slug, route
- Required sections per page type
- `<!-- METADATA -->` delimiter (REQUIRED — hard boundary between content and metadata)
- `## SEO Principles Applied` evidence table
- `## Handoff Notes`

> **Parser contract:** Everything after `<!-- METADATA -->` is writer-internal metadata. Downstream consumers truncate at this delimiter per the [deliverable metadata boundary convention](../_shared/subroutines/conventions/deliverable-metadata-boundary.md). Content after it MUST NOT appear in rendered pages.

> **Render-ready contract:** Visible-copy field values (H1, H2, anchor text, CTA labels) MUST be production-ready strings with no authoring labels and no derived taxonomy particles. See the render-ready field contract in [`kit/contracts.md`](kit/contracts.md#render-ready-field-contract).

## Validation Contract

Written page markdown is deterministically checked by the `content-quality-check` blueprint phase after `content-writing-verify` and before design work begins. That phase runs `test-content-quality`, which uses `.claude/skills/_shared/libraries/humanizer-validator/` to validate only body content between YAML frontmatter and `<!-- METADATA -->`.

The validator checks pass-1 humanizer-contract rules, paragraph-structure rules, and the deterministic Audience Language Contract for visible body copy plus matched unit-spec SEO metadata. It emits grouped reports and never rewrites copy. Fixes route through `.claude/skills/_shared/subroutines/targeted/apply-change.md` or a bounded `write-content/targeted/apply-change` invocation.

To accept one known exception, place `<!-- pv-skip: <reason> -->` on the standalone line immediately before the paragraph. Empty reasons after trim halt with `EMPTY_SKIP_REASON`. Bulk acceptance is only an operator checkpoint decision; `write-content` and `test-content-quality` do not accept an `accept_all_and_advance` handoff input.

## Validation Checklist

### Execution
- [ ] Log exists at correct path
- [ ] Agent output includes `Log: [handoff.outputs.log_path]`

### Input Validation
- [ ] Input Validation (BLOCKING) executed first
- [ ] No invented data for missing inputs

### Partitioned Execution
- [ ] Kit/quickref.md loaded
- [ ] Required libraries loaded
- [ ] Manifest.yaml exists and current
- [ ] All units have corresponding files

### Content Quality
- [ ] SEO evidence table has all 12 principles
- [ ] Humanizer pass-1 hard-fail rules (`chatbot-artifacts`, `knowledge-cutoff`) have zero matches
- [ ] Humanizer pass-1 density-capped rules (`em-dash`, `banned-words`, `formulaic-sentences`, `promotional-tone`, `vague-attribution`, `hedging`, `formatting-tells`) comply with cumulative-signal thresholds
- [ ] Paragraph structure per `kit/contracts.md`
- [ ] CTAs vectorized with service + location
- [ ] No placeholder text remains

## Quality Criteria

**Strong content:** Location in first 100 words, vectorized CTAs, brand re-anchoring every 3 sentences, humanizer compliant, evidence table complete.

**Weak content:** Generic CTAs, pronoun drift, missing geographical vectors, AI-tell clusters, citation nuggets on every H2.

## Handoff Requirements

- Manifest path for verification
- Completed pages list
- Any missing info or follow-up needed
