# [Skill Name] Contracts

Hard rules and schemas for `[prefix]-[skill-name]`. All unit writers must follow these contracts.

---

## Shared Skill-Shape Anchors

- Dispatch contract: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
- Subroutines catalog: `/.claude/skills/_shared/common-boilerplate.md#subroutines-catalog`
- Targeted apply-change skeleton: `/.claude/skills/_shared/subroutines/targeted/apply-change.md`

---

## Parallel Unit Contract

For parallel unit execution (`parallelizable: true`), units follow the Prep → Units → Finalize model.

### Execution Model

```
PREP (Sequential)          UNIT EXECUTION (Parallel)       FINALIZE (Sequential)
─────────────────────────  ─────────────────────────────   ─────────────────────
Read shared sources ONCE →  SPEC-FIRST: Unit spec has       Handle cross-unit work
Extract ALL data        →    everything needed             - Consistency checks
Write complete specs       If spec complete → no shared    - Dedupe / link validation
                            file reads needed              - Manifest rollup
```

### Spec-First Principle

Unit specs must contain all **INPUT DATA** the unit agent needs. Libraries are injected by the skill's `context_loading` contract; do not rely on unit agents reading shared source files to recover missing input data.

**Token efficiency:** Comes from units not making READ tool calls to shared files, not from libraries being absent. Units have full methodology context; they just don't need to fetch input data.

### Allowed Reads (Unit Execution)

These are FILE READS (tool calls). Libraries are injected separately and always available.

| Read | Purpose | Required |
|------|---------|----------|
| Unit spec YAML | All unit-specific data | Yes |
| Run manifest | Status tracking | Yes |
| Existing artifact | Rewrites only | If rewriting |
| [Skill-specific] | [Purpose] | [Required?] |

### Forbidden Reads (Unit Execution)

Do not make Read tool calls to these files. Their data should already be in the unit spec.

| File | Why Forbidden | Where It Belongs |
|------|---------------|------------------|
| [Upstream planning doc] | Contains ALL items; extract target into spec | Prep phase |
| [Global mapping/config] | Contains ALL data; extract target row into spec | Prep phase |
| Other unit specs | Cross-unit data | Finalize phase |

### Failure Mode

If unit spec is missing required data:

1. **Do not** read shared files to find the data
2. **Do not** ship partial output to stay under budget
3. **DO** set `status: failed` + `reason: "Missing [field]"` in manifest
4. **DO** fail fast and let prep phase be corrected

### Required Unit Spec Fields

For `unit_type: [type]`:

```yaml
unit_id: string              # Required: item slug
unit_type: string            # Required: subroutine type
output_relpath: string       # Required: relative output path
route: string                # Required: final route (if applicable)

inputs:
  [field]: [type]            # Required: [description]
  [field]: [type]            # Required: [description]

source:
  path: string               # Reference to upstream source
  section: string            # Section in upstream source

status: pending | in_progress | complete | failed
reason: string | null        # Failure reason if status=failed
```

---

## Batch Execution Contract

For bounded parallelization (`unit_execution.batching` defined), the orchestrator spawns `parallel_max` batch agents instead of N unit agents.

### Batch Agent Inputs

Each batch agent receives:

| Input | Type | Description |
|-------|------|-------------|
| `batch_id` | integer | Batch number (1-based) |
| `manifest_path` | path | Path to manifest.yaml |
| `batch_assignments_path` | path | Path to _batch-assignments.yaml |

### Batch Assignments Schema

```yaml
total_units: number
total_batches: number
units_per_batch: number          # From unit_execution.batching.units_per_agent_per_round
batches:
  - batch_id: 1
    unit_ids: [string]           # Unit IDs assigned to this batch
    unit_count: number
  - batch_id: 2
    unit_ids: [string]
    unit_count: number
```

Prep runs `bun .claude/skills/_shared/scripts/batch-lane.ts fit` on candidate batches before writing this file — regrouping `context-over-limit` batches into more batches and re-checking, reporting `unit-over-limit`/`handoff-over-limit` to the operator and writing nothing.

### Batch Execution Rules

1. **INLINE execution:** Batch agent executes unit subroutines directly, not via Skill spawn
2. **Continue on failure:** Mark failed units and continue to next unit
3. **Manifest sync:** Update manifest after each unit completes
4. **Immutable assignments:** _batch-assignments.yaml is read-only during execution
5. **Recovery:** Re-running same batch_id skips units already `complete` or `failed`

---

## Unit Artifact Contract

### Required Frontmatter Fields

```yaml
created: YYYY-MM-DD          # Required
skill: [prefix]-[skill-name]  # Required, exact value
status: draft                # Required: draft | review | approved
unit_type: "[type]"          # Required
unit_id: "[slug]"            # Required: path-safe identifier
```

### Required Sections (All Units)

Every unit must include:

1. **Content Sections** - Unit-type-specific
2. **Handoff Notes** - `<!-- METADATA -->` delimiter followed by `## Handoff Notes` with Completed, Decisions, Open (per deliverable metadata boundary convention)

---

## Manifest Contract

### Manifest Location

Always at `[output_path]/manifest.yaml`

### Manifest Schema

```yaml
project: string              # Required: project identifier
created: YYYY-MM-DD          # Required: creation date
skill: [prefix]-[skill-name]  # Required: exact skill name
status: in_progress | complete  # Required
total_units: number          # Required: count of units

updated: YYYY-MM-DD          # Required: last modification date

units:                       # Required: array of unit entries
  - unit_id: string          # Required: slug
    unit_type: string        # Required: matches subroutine name
    path: string             # Required: relative path
    status: pending | in_progress | complete | failed
    reason: string | null    # Failure reason if status=failed
```

### Status Transitions

| Current | Valid Next | Trigger |
|---------|------------|---------|
| `pending` | `in_progress` | Unit writer starts |
| `in_progress` | `complete` | Unit writer succeeds |
| `in_progress` | `failed` | Unit writer fails |
| `failed` | `in_progress` | Retry attempt |

### Manifest Status Rules

- `in_progress`: Any unit is pending or in_progress
- `complete`: All units are complete (none pending, none failed)

---

## [Domain-Specific Contracts]

[Add skill-specific contracts below as needed]
