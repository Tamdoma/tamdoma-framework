---
name: batch/batch-writer-base
parent_skill: _shared
type: shared
version: "1.0.0"
description: |
  Canonical batch-writer template for bounded parallelization.
  Processes multiple units sequentially within a single agent context.
  Used by unit-execution skills to run batched work across parallel_max agents.
inputs:
  required:
    - key: batch_id
      type: number
      description: "Which batch this agent processes (1-indexed)"
    - key: manifest_path
      type: path
      description: "Path to manifest.yaml for status tracking"
    - key: batch_assignments_path
      type: path
      description: "Path to immutable _batch-assignments.yaml"
outputs: []
---

# Batch Writer Base

## Purpose

This shared subroutine defines the canonical batch-writer contract. Each batch agent receives a subset of units and processes them sequentially within a single context, replacing N-agents-for-N-units with parallel_max agents (default 5) handling batches of units.

Skill-specific batch writers should follow this contract. Copy this structure into `[skill]/subroutines/batch/[name].md` and customize the unit execution logic.

## Batch Execution Contract

Three invariants that ALL batch writers must follow:

1. **INLINE execution** — Process each unit directly in the current agent context. Do NOT spawn Agent tools for individual units.
2. **Continue-on-failure** — If a unit fails, mark it `failed` in the manifest and continue to the next unit. Only abort the entire batch for critical infrastructure failures (missing manifest, corrupt assignments).
3. **Manifest sync** — After each unit completes (or fails), update its status in `manifest.yaml` immediately. This enables progress tracking and recovery.

### Allowed Operations

| Operation | Allowed? |
|-----------|----------|
| Read shared context (kit, brand voice, design tokens) | Yes (read-only) |
| Write per-unit output files | Yes |
| Update manifest.yaml unit status | Yes |
| Write batch summary log | Yes |
| Spawn Agent for individual units | **NO** |
| Write to shared artifacts (navigation.json, etc.) | **NO** |
| Coordinate with other batch agents | **NO** |
| Modify `_batch-assignments.yaml` | **NO** (immutable) |

## Input

All batch writers receive these required inputs via handoff:

| Input | Type | Description |
|-------|------|-------------|
| `batch_id` | number | Which batch this agent processes (1-indexed) |
| `manifest_path` | path | Path to `manifest.yaml` for status tracking |
| `batch_assignments_path` | path | Path to immutable `_batch-assignments.yaml` |

Skill-specific batch writers add additional shared inputs (e.g., `output_path`, `design_system_path`).

## Process

### Step 1: Load Batch Assignments

1. Read `_batch-assignments.yaml` from `batch_assignments_path`
2. Find the batch entry matching `batch_id`
3. If batch not found: `HALT: BATCH_NOT_FOUND: batch_id=[N]`
4. Extract the list of unit IDs for this batch

**IMMUTABILITY:** `_batch-assignments.yaml` is created by the prep subroutine and MUST NOT be modified during batch execution.

### Step 2: Load Shared Context (Optional)

Read any shared context files needed for unit execution (e.g., design tokens, component library, brand voice). These are read ONCE at batch start, not per-unit.

All shared context is **read-only** during batch execution.

### Step 3: Process Units (Sequential Loop)

```
FOR each unit_id in this batch's unit list:
  1. Read manifest.yaml — check unit status
     - If status != "pending": SKIP (already processed or in progress)
  2. Set unit status to "in_progress" in manifest.yaml
  3. EXECUTE UNIT INLINE:
     ┌─────────────────────────────────────────┐
     │ [Skill-specific unit execution logic]    │
     │                                          │
     │ DO:   Execute within current context     │
     │ DON'T: Spawn an Agent for this unit      │
     │                                          │
     │ Route by unit_type if needed:            │
     │   Read subroutines/units/[type].md       │
     │   Execute inline                         │
     └─────────────────────────────────────────┘
  4. Set unit status to "complete" in manifest.yaml
  5. CATCH any error:
     - Set unit status to "failed" with reason
     - Log the error
     - CONTINUE to next unit
```

### Step 4: Write Batch Summary Log

Write a markdown log to `handoff.outputs.log_path`:

```markdown
# Batch [batch_id] Summary

- **Batch ID:** [N]
- **Units assigned:** [count]
- **Completed:** [count]
- **Failed:** [count]
- **Skipped:** [count] (already processed)

## Unit Results

| Unit ID | Status | Output |
|---------|--------|--------|
| [id] | complete | [output path] |
| [id] | failed | [error reason] |
```

### Step 5: Return Minimal Output

```
DONE
Log: [handoff.outputs.log_path]
```

## Error Handling

| Error Level | Behavior |
|-------------|----------|
| Unit-level failure | Mark `failed` in manifest, log reason, continue to next unit |
| Batch-level failure | Abort only for: missing manifest, corrupt batch assignments, filesystem permission errors |
| Recovery | Re-run the same `batch_id` — the manifest skip-if-not-pending logic handles idempotency |

## Token Budget

Each batch agent operates within ~45K token budget. The prep subroutine distributes units to keep each batch within this budget. For skills with >75 total units (`parallel_max × 15`), the orchestrator runs additional rounds.

## Validation Checklist

- [ ] `_batch-assignments.yaml` read but never modified
- [ ] Each unit processed inline (no Agent spawns within batch)
- [ ] Manifest updated after each unit (complete or failed)
- [ ] Failed units do not abort the batch
- [ ] Shared artifacts are read-only during execution
- [ ] Batch summary log written to `log_path`
- [ ] Return format is exactly `DONE\nLog: [path]`
