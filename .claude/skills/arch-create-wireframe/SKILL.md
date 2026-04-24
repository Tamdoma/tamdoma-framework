---
name: arch-create-wireframe
description: |
  Covers local-business, national-brand, and e-commerce page families, including service, location, solution, product, category, pricing, and comparison pages.
  Creates simplified wireframes defining section names and order for each page template type. Produces a lightweight section-list artifact that serves as the single structural authority for content writing, design, and development. No element contracts, no paragraph mandates - just section identity and sequence.
version: "3.0.0"
_schema_version: "3.0.0"
model: opus
tools: Read, Write, Glob, Grep, Bash, WebSearch
output-type: artifact
workspace: architecture

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash, WebSearch]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"

kit:
  quickref: kit/quickref.md
  contracts: kit/contracts.md
  process: kit/process-wireframing.md

libraries:
  required:
    - path: libraries/section-patterns.md
      default_load: true
      purpose: Common section name reference (hero, CTA, footer, FAQ) - all scopes
    - path: libraries/national-section-patterns.md
      default_load: true
      purpose: National section name reference (feature grids, pricing, case studies)
    - path: libraries/ecommerce-section-patterns.md
      default_load: true
      purpose: E-commerce section name reference (product cards, checkout, cart)

context_loading:
  mode: legacy_full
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
    - key: subroutine
      type: string
      description: "Subroutine to execute (e.g., extraction/ia-deliverable)"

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
  Only definition (section-list) is batched per template type.
  Finalize (wireframe-merge) runs sequentially after all batches complete.
unit_execution:
  spec_path_pattern: "/.spec/workspaces/[workspace]/context/architecture/[project]/unit-specs/"
  manifest_path_pattern: "/.spec/workspaces/[workspace]/context/architecture/[project]/manifest.yaml"
  batch_assignments_pattern: "/.spec/workspaces/[workspace]/context/architecture/[project]/_batch-assignments.yaml"
  subroutine_path: "subroutines/batch/"
  batching:
    units_per_agent_per_round: 5
  allowed_prep:
    - "prep/compute-template-batches"
---

# Create Wireframe

## Orchestrator Contract

### What This Skill Produces

A **section list** per template type: an ordered list of section identifiers (kebab-case IDs) that defines what sections appear on pages of that type and in what order. Nothing more.

Section identifiers use the format defined in `/.claude/skills/_shared/constants/section-markers.json`. These same IDs are used by the writer as `<!-- section: {id} -->` markers, by the composition skill for section mapping, and by dev-build for content extraction.

### Subroutines

| Subroutine | Description |
|------------|-------------|
| `extraction/ia-deliverable` | Read and extract template types from IA deliverable |
| `research/page-section-intelligence` | Research competitive landscape, integrate domain knowledge - outputs `_section-research.yaml` |
| `definition/section-skeleton` | Define section list (names + order) per template type, consuming research |
| `patterns/section-referencing` | Reference standard section names from library |
| `prep/compute-template-batches` | Partition template types into batches for parallel wireframe building |
| `batch/template-build-batch` | Process a batch of template types for definition + patterns |
| `finalize/wireframe-merge` | Merge per-template outputs into final wireframes; write _wireframe-notes.md |

> **BLOCKING PREREQUISITE:** Before dispatching, execute Step 0 and all Step 0.x steps in ## Process. Skipping causes silent data loss.

**Subroutine Dispatcher:** When invoked with `subroutine: [partition]/[name]`, load and execute `subroutines/[partition]/[name].md`.

Supported partitions: `extraction`, `research`, `definition`, `patterns`, `prep`, `batch`, `finalize`

### Return Format (CC2.x Uniform)

```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include content samples, explanations, summaries, or next steps.

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When `subroutine` is present, dispatch only the requested subroutine after startup and skip unrelated post-dispatch sequencing.

If no `subroutine` is provided, `HALT: INVALID_HANDOFF: subroutine required`.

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

#### Step 2: Detect Scope and Load Libraries

Determine scope from `business_type` or `business_scope` input:

| Scope | has_ecommerce | Section Pattern Libraries |
|-------|--------------|--------------------------|
| LOCAL | false | `libraries/section-patterns.md` |
| LOCAL | true | `libraries/section-patterns.md` + `libraries/ecommerce-section-patterns.md` |
| NATIONAL | false | `libraries/section-patterns.md` + `libraries/national-section-patterns.md` |
| NATIONAL | true | All three libraries |
| ECOMMERCE | - | `libraries/section-patterns.md` + `libraries/ecommerce-section-patterns.md` |

#### Step 3: Execute Wireframing Process

Load and follow `kit/process-wireframing.md` - the wireframe creation process covering:
- Reading IA deliverable and extracting template types
- Researching section intelligence (outputs `_section-research.yaml`)
- Identifying wireframes needed
- Defining section lists (names + order only) per template type
- Referencing section names from loaded libraries
- Writing wireframe files using `kit/wireframe-template.md`
- Creating `_wireframe-notes.md` with decisions and research evidence
- Validating against checklist

#### Final Step: Write Execution Log

Write log to `handoff.outputs.log_path`. Log must include: Summary, Deliverables Created, Decisions, Handoff Notes.
