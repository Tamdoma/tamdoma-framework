---
name: arch-create-wireframe
description: |
  Covers local-business, national-brand, and e-commerce page families, including service, location, solution, product, category, pricing, and comparison pages.
  Creates simplified wireframes defining section names and order for each page template type. Produces a lightweight section-list artifact that serves as the single structural authority for content writing, design, and development. No element contracts, no paragraph mandates - just section identity and sequence.
version: "3.0.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: high
tools: Read, Write, Glob, Grep, Bash, WebSearch
output-type: artifact
workspace: architecture

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash, WebSearch]
argument-hint: "[handoff-json-path]"
argument-kind: handoff

kit:
  quickref: kit/quickref.md
  contracts: kit/contracts.md
  process: kit/process-wireframing.md

libraries:
  required:
    - path: libraries/section-patterns.md
      purpose: Common section name reference (hero, CTA, footer, FAQ) - all scopes
    - path: libraries/national-section-patterns.md
      purpose: National section name reference (feature grids, pricing, case studies)
    - path: libraries/ecommerce-section-patterns.md
      purpose: E-commerce section name reference (product cards, checkout, cart)

context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries:
        - libraries/section-patterns.md
        - libraries/national-section-patterns.md
        - libraries/ecommerce-section-patterns.md
    subroutines:
      definition/section-skeleton:
        libraries:
          - libraries/section-patterns.md
          - libraries/national-section-patterns.md
          - libraries/ecommerce-section-patterns.md
      extraction/ia-deliverable:
        libraries: []
      finalize/section-traceability:
        libraries: []
      finalize/wireframe-merge:
        libraries:
          - libraries/section-patterns.md
          - libraries/national-section-patterns.md
          - libraries/ecommerce-section-patterns.md
      patterns/section-referencing:
        libraries:
          - libraries/section-patterns.md
          - libraries/national-section-patterns.md
          - libraries/ecommerce-section-patterns.md
      prep/compute-template-batches:
        libraries: []
      research/page-section-intelligence:
        libraries: []
      targeted/apply-change:
        libraries:
          - libraries/section-patterns.md
          - libraries/national-section-patterns.md
          - libraries/ecommerce-section-patterns.md
inputs:
  required:
    - key: ia_path
      type: path
      description: "Path to IA deliverable (architecture.md)"
    - key: navigation_path
      type: path
      description: "Path to navigation structure file"
    - key: business_type
      type: string
      description: "Business type (PLB, SAB, B2B, B2C, ECOMMERCE)"
    - key: output_path
      type: path
      description: "Where to write wireframe deliverables"
  optional:
    - key: business_scope
      type: enum
      values: [LOCAL, NATIONAL, ECOMMERCE]
      description: "Business scope (determines which section pattern library to reference)"
    - key: has_ecommerce
      type: boolean
      description: "True if business has ecommerce addon. Loads ecommerce section patterns additionally."
    - key: user_goals_path
      type: path
      description: "Path to user goals/objectives file"
    - key: user_audience_path
      type: path
      description: "Path to user audience file"
    - key: industry
      type: string
      description: "Industry vertical - used by research subroutine for competitor discovery"
    - key: niche
      type: string
      description: "Niche within industry - refines competitor search queries"
    - key: max_competitors_per_template
      type: number
      description: "Max competitor URLs to analyze per template type (default: 3)"
    - key: max_total_research_pages
      type: number
      description: "Max total browser pages across all templates (default: 15)"
    - key: media_path
      type: path
      description: "Path to user-provided photos directory (informational only - wireframes no longer annotate photo slots)"

produces:
  - key: wireframes_path
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/wireframes/[project]/"
    format: directory
    description: "Directory containing simplified wireframe files (section lists) for each page template"

# PE2: Parallel Execution Flags
parallelizable: true
parallel_dimension: templates
parallel_max: 5
parallel_notes: |
  Research (page-section-intelligence) runs sequentially for all template types - NOT parallelized.
  Definition and pattern-referencing are batched per template type (unit `template-type` → `patterns/section-referencing`).
  Finalize (wireframe-merge) runs sequentially after all batches complete.
unit_execution:
  spec_path_pattern: "/.spec/workspaces/[workspace]/context/architecture/[project]/unit-specs/"
  manifest_path_pattern: "/.spec/workspaces/[workspace]/context/architecture/[project]/unit-specs/manifest.yaml"
  batch_assignments_pattern: "/.spec/workspaces/[workspace]/context/architecture/[project]/unit-specs/_batch-assignments.yaml"
  subroutine_path: "arch-template-build-batch"
  batching:
    units_per_agent_per_round: 8
  allowed_prep:
    - "prep/compute-template-batches"
routes:
  default:
    - extraction/ia-deliverable
    - research/page-section-intelligence
    - definition/section-skeleton
    - patterns/section-referencing
    - prep/compute-template-batches
    - finalize/section-traceability
    - finalize/wireframe-merge
  prep:
    - prep/compute-template-batches
  targeted:
    - targeted/apply-change
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-wireframe "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-wireframe "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-wireframe "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-wireframe "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-wireframe "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-wireframe "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-wireframe "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-wireframe "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-wireframe "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-wireframe "$ARGUMENTS" --page 10`

# Create Wireframe

## Orchestrator Contract

### What This Skill Produces

A **section list** per template type: an ordered list of section identifiers (kebab-case IDs) that defines what sections appear on pages of that type and in what order. Nothing more.

Section identifiers use the format defined in `/.claude/skills/_shared/constants/section-markers.json`. These same IDs are used by the writer as `<!-- section: {id} -->` markers, by the composition skill for section mapping, and by dev-build for content extraction.

> **BLOCKING PREREQUISITE:** Before dispatching, execute Step 0 and all Step 0.x steps in ## Process. Skipping causes silent data loss.

Supported partitions: `extraction`, `research`, `definition`, `patterns`, `prep`, `targeted`, `finalize`

### Return Format (CC2.x Uniform)

```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include content samples, explanations, summaries, or next steps.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `definition/section-skeleton` | Define the section list (names and order) for each wireframe template type. | Invoke during Steps 4-5 of arch-create-wireframe. | yes | template_type, sections, section_research | Returns an ordered section list for the template type. |
| `extraction/ia-deliverable` | Read and extract template types and sections from IA deliverable. | Invoke during Step 2 of arch-create-wireframe. | yes | ia_path, navigation_path | Returns: - Template type list with counts |
| `finalize/section-traceability` | Cross-reference gate verifying every emitted section traces to research or IA extraction; HALTs on unbacked or unaddressed sections. | Run after all batch templates are complete and before wireframe merge writes `_wireframe-notes.md`. | yes | manifest_path, output_path, section_research_path, ia_sections_path | PASS or HALT with `SOURCE_MAP_MISSING`, `UNBACKED_SECTION`, `INVALID_SOURCE_TIER`, or `UNADDRESSED_CONSENSUS_SECTION`. |
| `finalize/wireframe-merge` | Aggregates per-template wireframe outputs from batch agents into the final wireframe deliverables. |  | yes | manifest_path, output_path, section_research_path, wireframe_notes, log |  |
| `patterns/section-referencing` | Reference standard section patterns from pattern library for consistency. | Invoke during Step 5 of arch-create-wireframe. | yes | sections | Returns: - Pattern assignments per section |
| `prep/compute-template-batches` | Partitions template types into batches for parallel wireframe building. |  | yes | output_path, template_types, section_research_path, batch_assignments, manifest |  |
| `research/page-section-intelligence` | Research competitive landscape, integrate domain knowledge from `/.spec/shared/business/`, and apply expert IA methodologies to produce a research-enriched section inventory. | Invoke during Step 2.5 of arch-create-wireframe, after IA extraction (Step 2) and before section definition (Step 4). | yes | business_type, template_types, ia_sections, business_data_path, industry | Write `_section-research.yaml` to the wireframe output directory: research_status, coverage, degraded_reasons, methodology_applied, templates |
| `targeted/apply-change` | Thin wrapper over the shared focused-change skeleton for existing wireframe artifact edits. | A bounded section-list change is requested without rerunning research, batching, or merge. | yes | wireframes_path | affected_files |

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

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When the resolved route carries entries, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing.

If the resolved route carries no entries, local-plan from the objective and resolved inputs before choosing an advertised wireframe route.

## Execution Procedure

### Process

#### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` and `handoff.outputs.*`
5. If handoff is invalid: `HALT: INVALID_HANDOFF`

#### Step 0.5: Business Data Discovery

If `business_data_path` is present in handoff inputs, discover relevant business data per [business-data-discovery.md](../_shared/business-data-discovery.md).

**Data categories for this skill:** `goals`, `business`, `customers`

Skip any categories already provided via explicit handoff inputs.

#### Step 1: Input Validation (BLOCKING)

Verify ALL required inputs:
- [ ] IA deliverable: [path or MISSING]
- [ ] Navigation structure: [path or MISSING]
- [ ] Business type: [value or MISSING]

If MISSING: search `/.spec/shared/business/**/*` and previous deliverables. If STILL MISSING: `HALT: MISSING_INPUT: [list]`.

#### Detect Scope and Load Libraries

Determine scope from `business_type` or `business_scope` input:

| Scope | has_ecommerce | Section Pattern Libraries |
|-------|--------------|--------------------------|
| LOCAL | false | `libraries/section-patterns.md` |
| LOCAL | true | `libraries/section-patterns.md` + `libraries/ecommerce-section-patterns.md` |
| NATIONAL | false | `libraries/section-patterns.md` + `libraries/national-section-patterns.md` |
| NATIONAL | true | All three libraries |
| ECOMMERCE | - | `libraries/section-patterns.md` + `libraries/ecommerce-section-patterns.md` |

#### Execute Wireframing Process

Load and follow `kit/process-wireframing.md` - the wireframe creation process covering:
- Reading IA deliverable and extracting template types
- Researching section intelligence (outputs `_section-research.yaml`)
- Identifying wireframes needed
- Defining section lists (names + order only) per template type
- Referencing section names from loaded libraries
- Writing wireframe files using `kit/wireframe-template.md`
- Running the `finalize/section-traceability` cross-reference gate
- Creating `_wireframe-notes.md` with decisions and research evidence
- Validating against checklist

#### Step 10: Write Execution Log

Write log to `handoff.outputs.log_path`. Log must include: Summary, Deliverables Created, Decisions, Handoff Notes.
