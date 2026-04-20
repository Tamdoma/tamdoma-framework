---
name: prep/compute-batch-assignments
parent_skill: [prefix]-[skill-name]
version: "1.0.0"
description: |
  Partitions [units] into batches for bounded parallel execution.
  Writes immutable _batch-assignments.yaml and initial manifest.yaml.
---

# Compute Batch Assignments

## Purpose

Reads the inventory of work items, partitions them into batches sized for parallel execution, and writes the immutable `_batch-assignments.yaml` that drives batch-writer agents. Also initializes `manifest.yaml` with all units at `pending` status.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Where to write batch assignments and manifest |
| [skill-specific inputs for inventory discovery] | | | |

## Phase Gate (Optional)

<!-- Add prerequisite checks here if batch execution depends on prior phases -->
<!-- Example: navigation pre-pass must be complete before content extraction batching -->

Verify prerequisites before computing assignments:
- [ ] [Prerequisite 1 exists / completed]
- [ ] [Prerequisite 2 exists / completed]

If any prerequisite is missing: `HALT: PHASE_GATE_FAILED: [reason]`

## Process

### Step 1: Read Inventory

Discover all items that need processing:
1. [Read source data — IA, manifest, page list, etc.]
2. Collect items into a list with `unit_id` and `unit_type` per item
3. If zero items found: `HALT: NO_ITEMS_FOR_BATCHING: [diagnostics]`

### Step 2: Read Parallel Config

Read `parallel_max` and `units_per_agent_per_round` from the parent skill's SKILL.md frontmatter:
- `parallel_max`: default 5 (number of batch agents per round)
- `units_per_agent_per_round`: default 5 (units per batch agent)

### Step 3: Partition Into Batches

Use round-robin distribution:

```
batch_size = units_per_agent_per_round
total_batches = ceil(total_units / batch_size)
total_rounds = ceil(total_batches / parallel_max)

FOR each unit (index i):
  batch_id = (i % total_batches) + 1
  Assign unit to batch[batch_id]
```

### Step 4: Write `_batch-assignments.yaml`

Write to `[output_path]/_batch-assignments.yaml`:

```yaml
config:
  parallel_max: 5
  units_per_agent_per_round: 5
  total_units: [N]
  total_batches: [M]
  total_rounds: [R]
batches:
  - batch_id: 1
    unit_ids: [id-1, id-2, id-3]
    unit_count: 3
  - batch_id: 2
    unit_ids: [id-4, id-5, id-6]
    unit_count: 3
rounds:
  - round_number: 1
    batch_ids: [1, 2, 3, 4, 5]
    units_in_round: [N]
```

**This file is IMMUTABLE after creation.** Batch writers must not modify it.

**Path constraint:** `output_path` must resolve under `.spec/` to satisfy containment enforcement.

### Step 5: Write Initial `manifest.yaml`

Write to `[output_path]/manifest.yaml`:

```yaml
skill: [parent-skill-name]
phase: prep
status: in_progress
created: [YYYY-MM-DD]
batching:
  parallel_max: 5
  total_batches: [M]
units:
  - unit_id: [id]
    unit_type: [type]
    batch_id: 1
    status: pending
  # ... all units with status: pending
```

### Step 6: Return Summary

```
BATCH ASSIGNMENTS COMPUTED
==========================
Total units: [N]
Total batches: [M]
Total rounds: [R]
Path: [output_path]/_batch-assignments.yaml
Manifest: [output_path]/manifest.yaml
```

## Validation Checklist

- [ ] All inventory items accounted for in batch assignments
- [ ] `_batch-assignments.yaml` written with correct schema
- [ ] `manifest.yaml` initialized with all units at `pending`
- [ ] Batch sizes do not exceed `units_per_agent_per_round`
- [ ] Output paths are under `.spec/`
- [ ] Zero-item case handled with HALT + diagnostics
