---
name: write-content
version: "4.0.0"
_schema_version: "3.0.1"
description: Writes website copy in the client's own voice for any business scope — local (PLB/SAB), national (B2B/B2C), and e-commerce — using customers' sourced words and facts from business records. Creates service pages, location pages, solution pages, industry pages, product pages, category pages, buying guides, comparison pages, and all standard pages (homepage, about, contact, legal). Does NOT create website structure, URL hierarchy, or information architecture — only writes text content.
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
    - key: neutral_draft_approval
      type: string
      description: "Who approved a plain neutral draft without a client voice source, and when, as the operator recorded it"
    - key: rewrite_unit_ids
      type: array
      description: "Unit ids for a prep rewrite: re-spec only these units and mark the manifest, leaving other specs, units[] and batch assignments untouched"
    - key: no_customer_words_approval
      type: string
      description: "Who approved drafting without customer words, when and why, as the operator recorded it"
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
    - { path: libraries/writer-brief.md }
  optional:
    - libraries/press-release/INDEX.md
context_loading:
  mode: conditional
  always: { libraries: [libraries/writer-brief.md] }
  targets:
    full: { libraries: [] }
    subroutines:
      finalize/sync-manifest: { libraries: [] }
      prep/extract-unit-specs: { libraries: [] }
      prep/init-manifest: { libraries: [] }
      targeted/apply-change: { libraries: [] }
      targeted/missing-sections: { libraries: [] }
      targeted/rendered-review: { libraries: [] }
      targeted/violations: { libraries: [] }
      units/buying-guide: { libraries: [] }
      units/case-study-page: { libraries: [] }
      units/category-page: { libraries: [] }
      units/commerce-functional: { libraries: [] }
      units/comparison-page: { libraries: [] }
      units/core-about: { libraries: [] }
      units/core-contact: { libraries: [] }
      units/core-homepage: { libraries: [] }
      units/core-pricing: { libraries: [] }
      units/industry-page: { libraries: [] }
      units/legal-page: { libraries: [] }
      units/location-page: { libraries: [] }
      units/product-page: { libraries: [] }
      units/resource-page: { libraries: [] }
      units/service-page: { libraries: [] }
      units/solution-page: { libraries: [] }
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
  default: [prep/extract-unit-specs, prep/init-manifest]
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
| `finalize/sync-manifest` | Reconcile `manifest.yaml` unit statuses against files actually written to disk. | Finalize phase of write-content, after all parallel unit writers finish. | yes | manifest_path | Updated manifest.yaml with per-unit status counts |
| `prep/extract-unit-specs` | Transforms IA deliverable and business data into deterministic YAML unit spec files. Each spec defines one... | Prep phase of content writing execution - Before spawning parallel page writer Tasks | yes | ia_path, business_data_path, spec_output_path, output_path, meta_mapping_path | Unit spec files at `[spec_output_path]/[unit_id].yaml` - Internal links map at `[spec_output_path]/internal... |
| `prep/init-manifest` | Creates the `manifest.yaml` file that tracks page completion status. Enables verification, progress trackin... | After `prep/extract-unit-specs` completes - Before spawning parallel page writer Tasks | yes | spec_path, output_path, project, batch_assignments_path, manifest | Manifest file at `[output_path]/manifest.yaml` - Output directories created |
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
| `units/location-page` | Writes a single location page based on a pre-generated unit spec. Emphasizes local landmarks and service area d... | Unit dispatch through `write-batch` work.items with `unit_type: location-page` - Unit spec has `unit_type: location-page` | yes | unit_spec_path, output_path, manifest_path, unit_id, route | Page file at `[output_path]/location-pages/[unit_id].md` - Updated manifest entry (direct dispatch only) |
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

Creates ready-to-use markdown website copy for any business scope — local (PLB/SAB), national (B2B/B2C), and e-commerce — in the client's own voice, using customers' sourced words and facts from business records. Each page does the job its unit spec names.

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

Step 0.5 runs for prep and whole-skill routes only. A `write-batch` worker dispatch skips it: the unit specs already carry the business data and section structure, and the worker reads only its `source_paths` from the business folder.

For in-scope content types (`homepage`, `about`, `service-page`, `location-page`, `solution-page`, `industry-page`, `case-study-page`, `resource-page`), `business_data_path` is mandatory. HALT with `MISSING_BUSINESS_DATA` when the handoff omits it.

Discover relevant business data per [business-data-discovery.md](../_shared/business-data-discovery.md).

**Data categories for this skill:** `business`, `team`, `solutions`, `industries`, `customers/testimonials`, `brand/voice`

For in-scope content types, `business` and `team` are mandatory discovery categories. HALT with `MISSING_BUSINESS_DATA: business` or `MISSING_BUSINESS_DATA: team` when either category has zero hits. This override is local to `write-content`; the shared discovery default remains sparse-folder tolerant.

Skip any categories already provided via explicit handoff inputs.

### 1. Input Validation (BLOCKING)

Verify required inputs exist. HALT if missing: "HALT: MISSING_INPUT: [list]"

### 2. Writer Brief

Follow `libraries/writer-brief.md`. It is injected at spawn time and defines voice, truth, page job and the structural outputs.

### 3. Dispatch Based on Subroutine

**If prep phase:**
- `prep/extract-unit-specs` → Generate unit spec YAMLs from IA
- `prep/init-manifest` → Initialize manifest with pending units

**If unit execution:**
- `write-batch` routes each unit in `work.items` to `units/[unit-type]` and writes one page per unit
- The writer never touches the manifest. After the round the orchestrator runs `bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest_path>`, which marks a unit complete from the recorded unit outcome and pending otherwise

### 4. Write Execution Log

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
- [ ] Follows `libraries/writer-brief.md`
- [ ] No placeholder text remains

## Handoff Requirements

- Manifest path for verification
- Completed pages list
- Any missing info or follow-up needed
