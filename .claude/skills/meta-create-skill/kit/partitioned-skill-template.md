---
name: [prefix]-[action]-[object]  # e.g., arch-create-wireframe, dev-build-astro
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  [Semantic description following 6 LLM-friendly principles: 40-80 words]
model: claude-opus-5
effort: low
tools: Read, Write, Glob, Grep
output-type: artifact
workspace: [arch|cast|design|dev|meta|test|write]

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"

kit:
  quickref: kit/quickref.md
  contracts: kit/contracts.md
  templates: kit/templates.md
libraries:
  required:
    - path: libraries/[domain]-reference.md
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries: [libraries/[domain]-reference.md]
    subroutines:
      prep/compute-batch-assignments:
        libraries: []
      batch/[unit]-batch:
        libraries: [libraries/[domain]-reference.md]
unit_execution:
  spec_path_pattern: "/.spec/[workspace]/context/[project]/unit-specs/"
  manifest_path_pattern: "/.spec/[workspace]/context/[project]/manifest.yaml"
  batch_assignments_pattern: "/.spec/[workspace]/context/[project]/_batch-assignments.yaml"
  subroutine_path: "subroutines/batch/"
  batching:
    units_per_agent_per_round: 5
  allowed_prep:
    - "prep/compute-batch-assignments"
# NOTE: One control plane only.
# If using parallel_mode: internal instead of orchestrator-driven batching,
# remove the entire unit_execution block above and add:
#   parallel_mode: internal

# PE2: Parallel Execution Flags
parallelizable: true
parallel_dimension: units
parallel_max: 5
parallel_condition: null           # Condition for phased prereqs (e.g., "Layout must exist")
output_structure: per-unit
output_path_pattern: "/.spec/[workspace]/deliverables/[skill]/[project]/[unit-type]/[slug].md"
shared_inputs:
  - [shared_input_1]
  - [shared_input_2]
unique_inputs:
  - unit_spec_path
parallel_notes: |
  Each unit is an independent artifact with no shared state.
  Multiple units can be processed concurrently with shared context.

# Input Manifest (handoff.inputs.* contract)
# OPTIONAL: Only add when the contract is accurate. Skills work without it.
# See: /.claude/workflow/orchestrator/input-manifest.md
#
# inputs:
#   required:
#     - key: output_path
#       type: path                        # string|path|boolean|number|integer|array|enum|object
#       description: "Where to write deliverables"
#   optional:
#     - key: subroutines
#       type: array
#       description: "Ordered dispatcher targets (prep/*, units/*, finalize/*)"
#  # one_of:                               # any_of|exactly_one (optional)
#  #   - mode: any_of
#  #     keys: [design_system_path, use_smart_defaults]
#  #     description: "Provide a design system path OR set use_smart_defaults=true"
#   variants:
#     - when:
#         subroutines: ["units/service-page"]
#       required:
#         - key: unit_spec_path
#           type: path
#           description: "Unit spec YAML for the specific page"
---

# [Skill Name]

<!-- Cross-skill invocation: when body prose directs execution of another registered skill,
     append this sentence verbatim: Cross to that skill through the canonical lane: draft the
     handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and spawn through `Agent`.
     Native `Skill` invocation is rejected by design. -->

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|----|---------|----------|-----------|------------|-------------|
| `batch/batch-writer` | Process a batch of units sequentially. | Batch assignments exist and bounded parallel execution is active. | ordered-only | batch_id, manifest_path, batch_assignments_path | unit outputs, manifest updates |
| `finalize/[name]` | Perform cross-unit work such as dedupe, consistency, or link validation. | All units must be reviewed together before completion. | ordered-only | output_path, manifest_path | final manifest, cross-unit report |
| `prep/compute-batch-assignments` | Partition units into bounded batches. | Unit specs exist and the orchestrator needs batch work assignments. | ordered-only | manifest_path | _batch-assignments.yaml |
| `prep/extract-unit-specs` | Parse input into deterministic unit specs. | Shared source material must be split into unit specs before writing. | ordered-only | source inputs | unit spec files |
| `targeted/apply-change` | Thin wrapper over the shared focused-change skeleton for existing artifact edits. | A bounded artifact change is requested without rerunning the full skill pipeline. | yes | [artifact_path] | affected_files |
| `units/[unit-type]` | Write one specific unit type. | A unit spec selects this unit writer. | yes | unit_spec_path, output_path, manifest_path | unit artifact, manifest update |

When `handoff.subroutines` is omitted or empty, use `handoff.objective` and resolved `handoff.inputs.*` to choose the best advertised subroutine, run an ordered set, run the whole-skill/default path when that fits better, or HALT with `NEEDS_CLARIFICATION`. Whole-skill is legitimate when the request is broad setup, diagnosis, or non-unit orchestration rather than a specific target. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Dispatch

Run Step 0 and every Step 0.x startup/context-loading step before dispatch. Non-empty `handoff.subroutines` arrays execute exact targets in order, including the length-1 case `subroutines: ["partition/name"]`; never use the singular target field. Omitted or empty targets delegate local planning to this `SKILL.md`; `handoff.mode` does not decide dispatch behavior. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Purpose

See: `/.claude/skills/_shared/craftsmanship.md`

[2-3 sentences: what this produces and why it's valuable]

## Scaling

**Parallelizable:** Yes
**Max Concurrent Tasks:** 5 (parallel Tasks in flight at once)
**Items Per Agent:** 1-5 units per Agent (batch size)
**Threshold:** 10+ units mandatory parallel, 3+ units recommended
**Dimension:** units (each unit is an independent artifact)

## When This Skill Is Used

Orchestrator spawns [agent] with this skill when:
- [Trigger condition 1]
- [Trigger condition 2]

## Input

### Handoff JSON (CC2.x Pattern)

This skill receives all inputs via a handoff JSON file passed as `$ARGUMENTS`.

**BLOCKING: Read Handoff First**
```
1. Read handoff JSON from path: $ARGUMENTS
2. Validate: schema must be "handoff-v1"
3. Extract inputs from handoff.inputs.*
4. Extract output paths from handoff.outputs.*
5. HALT if $ARGUMENTS is empty or handoff is invalid
```

**Required:**
- `output_path`: Where to write deliverables
- `[input_1]`: [Description]
- `[input_2]`: [Description]

**For Unit Execution (passed to unit subroutines):**
- `unit_spec_path`: Path to unit spec YAML file (from prep phase)

**Optional:**
- `[optional_input]`: [Description] (null if not provided)

## Process

### Step 0: Load Handoff (BLOCKING)

This step runs before any other work.

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths:
   - `handoff.outputs.log_path` (required)
   - `handoff.outputs.deliverable_path` (single-file output) OR
   - `handoff.outputs.deliverable_dir` (batch/multi-file output with `work.items`)
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### Step 0.5: Semantic Discovery (when path-based inputs present)

If the handoff includes path-based inputs (`business_data_path`, `media_path`, or similar) — *required so downstream subroutines operate on real business assets instead of placeholders*:

1. For `business_data_path`: discover relevant business data per `/.claude/skills/_shared/business-data-discovery.md`.
   **Data categories for this skill:** [list categories relevant to this skill's domain]
2. For other path-based inputs: invoke `discovery/semantic-search` to find relevant content within the path.
   Read: `/.claude/skills/_shared/subroutines/discovery/semantic-search.md`

Skip any categories already provided via explicit handoff inputs. If no path-based inputs exist, skip this step entirely.

### Input Validation (BLOCKING)

See: `/.claude/skills/_shared/common-boilerplate.md#input-validation`

Required inputs for this skill:
- [ ] `output_path`: [value or MISSING]
- [ ] `[input_1]`: [value or MISSING]
- [ ] `[input_2]`: [value or MISSING]

If ANY required input is missing:
`HALT: MISSING_INPUT: [list]`

### 1. Load Kit Context

Load default context from kit/:
- `kit/quickref.md` (always loaded)
- `kit/contracts.md` (schemas and rules)

Libraries are injected according to `context_loading`: the `always` set plus the set bound to the selected subroutine targets (or `full` for whole-skill runs). Every subroutine needs an explicit binding.

### 2. Dispatch from Handoff Targets or Local Plan

If `handoff.subroutines` is non-empty, load each listed `subroutines/[partition]/[name].md` file in array order and execute inline.

If `handoff.subroutines` is omitted or empty, use the `## Subroutines` catalog plus `handoff.objective` to select one target, an ordered set, or the whole-skill path. HALT with `NEEDS_CLARIFICATION` when no safe plan exists.

Anti-patterns:
- Long reference manuals in `SKILL.md`
- Every-target-specific steps in the skill body
- Duplicated template prose across subroutines
- Branch-specific instructions in the body that belong in `subroutines/[partition]/[name].md`

### Finalize Phase (Optional)

If skill requires cross-unit coupling (dedupe, consistency checks, link validation):

1. Create `subroutines/finalize/` directory
2. Add finalize subroutine that runs AFTER all units complete
3. Finalize reads all unit outputs, performs global work, marks run complete

**When to add Finalize:**
- Cross-unit link validation
- Dedupe or consistency checks across units
- Aggregate reports or manifests
- Post-processing that requires all unit outputs

### 3. [Additional Process Steps]

[Skill-specific process steps]

### Final Step: Write Execution Log

Write log to: `/.spec/[workspace]/logs/[skill]/[YYYY-MM-DD]-[project].md`

Log must include:
- **Summary**: Units processed, status
- **Deliverables Created**: Paths to output files
- **Manifest Status**: Updated manifest path
- **Handoff Notes**: Any issues or follow-up needed

Return log path in Agent output: `Log: [path]`

## Output

**Convention:** If unit deliverables are markdown files consumed by downstream skills, each unit must include the `<!-- METADATA -->` delimiter before internal metadata sections (per `_shared/subroutines/conventions/deliverable-metadata-boundary.md`).

### Deliverable Location

Write to `output_path` provided by orchestrator, organized by unit type.

### Structure

```
[output_path]/
├── manifest.yaml              # Unit inventory (REQUIRED)
├── [unit-type-1]/
│   └── [slug].md
└── [unit-type-2]/
    └── [slug].md
```

### Manifest Format

```yaml
project: [project-name]
created: [YYYY-MM-DD]
skill: [prefix]-[skill-name]
status: in_progress | complete
total_units: [N]

units:
  - unit_id: [slug]
    unit_type: [type]
    path: [unit-type]/[slug].md
    route: /[route]/
    status: pending | in_progress | complete | failed
```

## Validation Checklist

### Execution Log
- [ ] Log exists at correct path
- [ ] Log includes Summary, Deliverables, Manifest Status, Handoff Notes
- [ ] Agent output includes `Log: [path]`

### Input Validation
- [ ] Input Validation block completed before proceeding
- [ ] All required inputs verified or HALT returned
- [ ] No invented data used for missing inputs

### Partitioned Execution
- [ ] Kit/quickref.md loaded as default context
- [ ] Required libraries loaded
- [ ] Unit specs exist at spec_path
- [ ] Manifest.yaml exists and is current
- [ ] All units in manifest have corresponding files

### [Domain-Specific Validation]
- [ ] [Domain check 1]
- [ ] [Domain check 2]
- [ ] [Domain check 3]

## Quality Criteria

**Good outputs:**
- [Quality indicator 1]
- [Quality indicator 2]
- Manifest accurately reflects unit status
- All units follow consistent structure

**Bad outputs:**
- [Anti-pattern 1]
- [Anti-pattern 2]
- Manifest out of sync with actual files
- Units missing required sections

## Handoff Requirements

The receiving agent/orchestrator needs:

- **Manifest path:** For verification and progress tracking
- **Completed units:** Which units were written
- **Open items:** Any units pending or failed
- **Context notes:** Decisions made during execution
