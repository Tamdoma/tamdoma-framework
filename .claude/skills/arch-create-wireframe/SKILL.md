---
name: arch-create-wireframe
description: |
  Covers local-business, national-brand, and e-commerce page families, including service, location, solution, product, category, pricing, and comparison pages.
  Builds wireframes from counted competition evidence in three phases: prep writes route facts and one unit input per read by script, batch workers write one topic card per read, finalize pools the cards into stems, assembles stem lists and page briefs by script and runs the traceability gate. Stem lists hold section identity and order only; briefs say what each section must resolve.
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

kit:
  quickref: kit/quickref.md
  contracts: kit/contracts.md
  process: kit/process-wireframing.md

libraries:
  required:
    - path: libraries/section-patterns.md
      purpose: Common section ids (hero, CTA, footer, FAQ, local-area), the fixed homepage list and the closed blocks list - all scopes
    - path: libraries/national-section-patterns.md
      purpose: National section ids (feature grids, pricing, case studies)
    - path: libraries/ecommerce-section-patterns.md
      purpose: E-commerce section ids (product cards, checkout, cart)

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
      finalize/pool-stems:
        libraries:
          - libraries/section-patterns.md
          - libraries/national-section-patterns.md
          - libraries/ecommerce-section-patterns.md
      finalize/section-traceability:
        libraries: []
      finalize/wireframe-merge:
        libraries:
          - libraries/section-patterns.md
          - libraries/national-section-patterns.md
          - libraries/ecommerce-section-patterns.md
      patterns/topic-card:
        libraries: []
      prep/plan-units:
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
      description: "Path to IA deliverable (ia.md)"
    - key: navigation_path
      type: path
      description: "Path to navigation structure file"
    - key: business_type
      type: string
      description: "Business type (PLB, SAB, B2B, B2C, ECOMMERCE)"
    - key: output_path
      type: path
      description: "Where to write wireframe deliverables (wireframes dir W)"
    - key: page_plan_path
      type: path
      default: "/.spec/workspaces/[workspace]/deliverables/architecture/ia/page-plan.yaml"
      description: "IA page plan: routes, page roles, services, reads, offices, locks and geo areas"
    - key: evidence_path
      type: path
      description: "Evidence dir E: /.spec/workspaces/[workspace]/deliverables/architecture/evidence/[project]/"
    - key: business_data_path
      type: path
      default: "/.spec/shared/business/"
      description: "Client business folder: offerings, facts/trust.yaml, facts/services.yaml, facts/gbp-profiles.yaml, locations/"
    - key: competition_report_path
      type: path
      default: "/.spec/workspaces/[workspace]/deliverables/architecture/competition/report.yaml"
      description: "Competition report from arch-extract-competition-data; its folder is the competition run dir"
    - key: competitor_marks_path
      type: path
      default: "/.spec/workspaces/[workspace]/deliverables/architecture/ia/competitors.yaml"
      description: "Competitor marks from arch-create-ia"
  optional:
    - key: business_scope
      type: enum
      values: [LOCAL, NATIONAL, ECOMMERCE]
      description: "Business scope (selects the pattern libraries and the count-topics route)"
    - key: has_ecommerce
      type: boolean
      description: "True if business has ecommerce addon. Loads ecommerce section patterns additionally."
    - key: user_goals_path
      type: path
      description: "Path to user goals/objectives file"
    - key: user_audience_path
      type: path
      description: "Path to user audience file"
    - key: media_path
      type: path
      description: "Path to user-provided photos directory (informational only - wireframes hold no photo slots)"

produces:
  - key: wireframes_path
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/wireframes/[project]/"
    format: directory
    description: "Directory containing simplified wireframe files (section lists) for each page template"

# PE2: Parallel Execution Flags
parallelizable: true
parallel_dimension: reads
parallel_max: 5
parallel_notes: |
  Prep (prep/plan-units) writes one unit per read. Each unit (`read-card` -> `patterns/topic-card`) writes one card.
  Finalize (pool-stems, section-traceability, wireframe-merge) runs once after every batch completes.
unit_execution:
  spec_path_pattern: "/.spec/workspaces/[workspace]/context/architecture/[project]/unit-specs/"
  manifest_path_pattern: "/.spec/workspaces/[workspace]/context/architecture/[project]/unit-specs/manifest.yaml"
  batch_assignments_pattern: "/.spec/workspaces/[workspace]/context/architecture/[project]/unit-specs/_batch-assignments.yaml"
  subroutine_path: "arch-template-build-batch"
  batching:
    units_per_agent_per_round: 8
  allowed_prep:
    - "prep/plan-units"
routes:
  default:
    - prep/plan-units
    - patterns/topic-card
    - finalize/pool-stems
    - finalize/section-traceability
    - finalize/wireframe-merge
  prep:
    - prep/plan-units
  finalize:
    - finalize/pool-stems
    - finalize/section-traceability
    - finalize/wireframe-merge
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

Per stem, a **stem list** `wireframes/<stem>.md` (ordered kebab-case section ids, nothing more), a **stem brief** `wireframes/briefs/<stem>.yaml`, and per page with a read or route facts a **page brief** `wireframes/briefs/<stem>/<route-key>.yaml`. Scripts write all three. Shapes are in `kit/contracts.md`.

Section identifiers use the format in `/.claude/skills/_shared/constants/section-markers.json`. The writer uses them as `<!-- section: {id} -->` markers, the composition skill for section mapping, and dev-build for content extraction.

> **BLOCKING PREREQUISITE:** Before dispatching, execute Step 0 and all Step 0.x steps in ## Process. Skipping causes silent data loss.

Supported partitions: `definition`, `finalize`, `patterns`, `prep`, `targeted`

### Phases

| Phase | Skill | Route |
|---|---|---|
| `wireframing-prep` | arch-create-wireframe | `prep` |
| `wireframing` | arch-template-build-batch (one `read-card` unit per read) | batch |
| `wireframing-finalize` | arch-create-wireframe | `finalize` |

All three are `checkpoint: false`. Route `default` runs prep, every unit inline, then finalize.

### Return Format (CC2.x Uniform)

```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include content samples, explanations, summaries, or next steps.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `definition/section-skeleton` | Define the sections of a stem with no read with a `sections` call from the pattern libraries, tier `default`. | Called from `finalize/pool-stems` for a stem with no read with a `sections` call. | yes | stem, template_type, routes | Sidecar sections for the stem. |
| `finalize/pool-stems` | Pool and count the cards and list borrow candidates by script, write one sidecar per stem with its borrowed-ban and `punished_bans` picks, assemble stem lists and briefs by script. | First finalize step, after every unit completes. | ordered-only | evidence_path, output_path, business_data_path | topic-map.yaml, counts.yaml, sidecars, stem lists, briefs |
| `finalize/section-traceability` | Run `verify-section-traceability.ts`; HALT on any failing code. | After `finalize/pool-stems`. | ordered-only | output_path, evidence_path, business_data_path | PASS, or HALT with the printed detail lines |
| `finalize/wireframe-merge` | Write `_wireframe-notes.md` once with the validated omission waivers. | After the traceability gate passes. | ordered-only | output_path | `_wireframe-notes.md`, log |
| `patterns/topic-card` | Batch unit: write one topic card for one read, with the evidence call and its rationale. | A `read-card` unit. | yes | spec_path, output_path | `E/cards/<read>.yaml` |
| `prep/plan-units` | Build the evidence, write route facts, unit inputs, manifest and batch assignments by script. | Prep. | ordered-only | page_plan_path, ia_path, competition_report_path, competitor_marks_path, business_data_path, evidence_path, output_path | route-facts.yaml, units/, manifest, `_batch-assignments.yaml` |
| `targeted/apply-change` | Thin wrapper over the shared focused-change skeleton for a bounded stem change through its sidecar. | A bounded section-list change without rerunning prep or the units. | yes | wireframes_path | affected_files |

> **BLOCKING PREREQUISITE:** Before dispatching or local-planning, complete startup and handoff validation. Skipping causes silent data loss because handoff inputs and output paths will not be loaded.

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

When the resolved route carries entries, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. In route `default`, run `patterns/topic-card` once per manifest unit. Do not reorder, skip, replace, or fall back to a whole-skill path.

When the resolved route carries no entries, local-plan from `handoff.objective` plus resolved inputs. Use the default route when the objective asks for the full skill outcome, or choose the best-fit advertised subroutine or ordered subroutine set when the objective clearly names narrower work. Halt with `NEEDS_CLARIFICATION` only when no safe advertised route exists.

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["<subroutine-id>", ...]
  rationale: "<short string>"
```

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When the resolved route carries entries, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing.

## Halts

- `MISSING_INPUT: <list>`: a required handoff input is absent.
- `INVALID_HANDOFF`: the handoff fails validation.
- `NEEDS_CLARIFICATION`: no safe advertised route fits the objective.
- `OVERRIDE_STALE: <file>: <key>`: an `overrides.yaml` stem or section id no longer exists (prep gate or `assemble-wireframes.ts`).
- `WIREFRAME_INVALID: <file>: <where>: unknown key; allowed ...; rerun wireframing`: a card, sidecar, brief, overrides file, route-facts file or unit input breaks its strict shape.
- Any failing code from `verify-section-traceability.ts` (`finalize/section-traceability`).
- Any non-zero exit of a prep or finalize script, with its printed line.

## Execution Procedure

### Process

#### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` and `handoff.outputs.*`
5. If handoff is invalid: `HALT: INVALID_HANDOFF`

#### Step 1: Input Validation (BLOCKING)

Verify every required input in the frontmatter is present. If any is missing: `HALT: MISSING_INPUT: [list]`.

#### Detect Scope and Load Libraries

Determine scope from `business_type` or `business_scope`. The scope also sets the `count-topics.ts` route (`local`, `national`, `ecommerce`).

| Scope | has_ecommerce | Section Pattern Libraries |
|-------|--------------|--------------------------|
| LOCAL | false | `libraries/section-patterns.md` |
| LOCAL | true | `libraries/section-patterns.md` + `libraries/ecommerce-section-patterns.md` |
| NATIONAL | false | `libraries/section-patterns.md` + `libraries/national-section-patterns.md` |
| NATIONAL | true | All three libraries |
| ECOMMERCE | - | `libraries/section-patterns.md` + `libraries/ecommerce-section-patterns.md` |

#### Execute The Route

Follow `kit/process-wireframing.md` and the route's subroutines in order. Scripts write every evidence file, brief and stem list. The model writes only cards and sidecars.

#### Run Gates

Last step, run gates: `bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS`; repeat until it reports the complete set. `prep-evidence` runs on route `prep` and `section-traceability` on route `finalize`.

#### Step 10: Write Execution Log

Write log to `handoff.outputs.log_path`. Log must include: Summary, Deliverables Created, every script line the subroutines say to copy, Decisions, Handoff Notes.
