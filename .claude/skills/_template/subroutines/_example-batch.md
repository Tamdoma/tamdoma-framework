---
name: batch/[name]
parent_skill: [prefix]-[skill-name]
version: "1.0.0"
description: |
  Batch writer for [skill]. Processes [unit description] sequentially
  within a single agent context (bounded parallelization).
---

# [Name] Batch Writer

## Purpose

Processes a batch of [units] assigned by the prep subroutine. Each batch agent handles a subset of units sequentially, replacing N-agents-for-N-units with parallel_max (5) batch agents.

**Contract:** See `/.claude/skills/_shared/subroutines/batch/batch-writer-base.md` for the canonical batch-writer contract.

## Batch Execution Contract

1. **INLINE** — Execute each unit in the current context. Do NOT spawn Agent tools.
2. **Continue-on-failure** — Mark failed units in manifest, continue to next unit.
3. **Manifest sync** — Update manifest.yaml after each unit completes or fails.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `batch_id` | number | Yes | Which batch this agent processes |
| `manifest_path` | path | Yes | Path to manifest.yaml |
| `batch_assignments_path` | path | Yes | Path to immutable _batch-assignments.yaml |
| `output_path` | path | Yes | [Skill-specific output directory] |

## Process

### Step 1: Load Batch Assignments

1. Read `_batch-assignments.yaml` from `batch_assignments_path`
2. Find batch entry for `batch_id`
3. If not found: `HALT: BATCH_NOT_FOUND: batch_id=[N]`
4. Extract unit IDs: `[unit_id_field]` array

**`_batch-assignments.yaml` is IMMUTABLE — do not modify.**

### Step 2: Load Shared Context

Read shared context once (not per-unit):
- [List shared context files this batch writer needs]
- All shared context is **read-only**

### Step 3: Process Each Unit

```
FOR each [unit_id] in this batch:
  1. Read manifest.yaml — if status != "pending", SKIP
  2. Set status → "in_progress" in manifest.yaml
  3. EXECUTE INLINE:
     ┌──────────────────────────────────────┐
     │  [Skill-specific unit logic here]    │
     │                                      │
     │  DO:   Work within current context   │
     │  DON'T: Use Agent tool for units     │
     └──────────────────────────────────────┘
  4. Set status → "complete" in manifest.yaml
  5. CATCH error:
     - Set status → "failed" + reason
     - CONTINUE to next unit
```

### Unit Type Routing (if applicable)

<!-- Delete this section if all units use the same logic -->

| Unit Type | Subroutine | Description |
|-----------|------------|-------------|
| `[type-a]` | `units/[type-a].md` | [What this unit type does] |
| `[type-b]` | `units/[type-b].md` | [What this unit type does] |

### Step 4: Write Batch Summary Log

Write to `handoff.outputs.log_path`:

```markdown
# Batch [batch_id] Summary

- **Units assigned:** [N]
- **Completed:** [N]
- **Failed:** [N]
- **Skipped:** [N]

## Unit Results

| Unit ID | Status | Output |
|---------|--------|--------|
```

### Step 5: Return

```
DONE
Log: [handoff.outputs.log_path]
```

## Validation Checklist

- [ ] `_batch-assignments.yaml` never modified
- [ ] No Agent spawns for individual units
- [ ] Manifest updated after each unit
- [ ] Failed units do not abort batch
- [ ] Shared artifacts read-only
- [ ] Log written, return is `DONE\nLog: [path]`
