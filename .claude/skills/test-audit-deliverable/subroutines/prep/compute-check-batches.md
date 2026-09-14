---
name: prep/compute-check-batches
parent_skill: test-audit-deliverable
version: "1.0.0"
description: |
  Partitions the three check categories into batches for concurrent execution.
  Each check category (universal, quality-criteria, category-rules) runs independently.
inputs:
  required:
    - key: target_skill
      type: string
      description: "Skill being audited"
    - key: deliverable_paths
      type: array
      description: "Deliverable file paths"
  optional:
    - key: category
      type: string
      description: "Category name (inferred from target_skill prefix if missing)"
    - key: scope
      type: enum
      description: "Validation depth"
outputs:
  - key: batch_assignments
    type: path
    description: "Batch assignments at context/testing/[project]/unit-specs/_batch-assignments.yaml"
  - key: manifest
    type: path
    description: "Initial manifest with 3 categories at pending"
---

# Compute Check Batches

## Purpose

Partitions the three independent check phases (universal, quality-criteria, category-rules) into batches for concurrent execution. Since there are exactly three check categories, this typically produces 3 single-category batches.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `target_skill` | string | Yes | Skill being audited |
| `deliverable_paths` | array | Yes | Deliverable file paths |
| `category` | string | No | Category name (inferred if missing) |
| `scope` | enum | No | Validation depth |

## Process

### Step 1: Enumerate Check Categories

Three independent check categories:
1. `checks/universal` — Structure, existence, format checks (applies to ALL deliverables)
2. `checks/quality-criteria` — Good/bad pattern matching against skill's quality criteria
3. `checks/category-rules` — Category-specific validation rules from rule packs

### Step 2: Partition Into Batches

```yaml
config:
  parallel_max: 2
  total_categories: 3
  total_batches: 3
batches:
  - batch_id: 1
    check_category: universal
    unit_ids: [universal]
  - batch_id: 2
    check_category: quality-criteria
    unit_ids: [quality-criteria]
  - batch_id: 3
    check_category: category-rules
    unit_ids: [category-rules]
```

`unit_ids` is the machine-read key `make-batch-handoffs.sh` joins against manifest `units[].unit_id`; each entry is the check category name.

### Step 3: Load Shared Context for Batch Agents

Pre-read and cache for distribution to batch agents:
1. Read target skill's SKILL.md for quality criteria and output spec
2. Infer category from `target_skill` prefix if not provided
3. Verify deliverable paths exist

### Step 4: Write Files

1. Write `_batch-assignments.yaml` to `context/testing/[project]/unit-specs/_batch-assignments.yaml`
2. Write initial manifest to `context/testing/[project]/unit-specs/manifest.yaml` with 3 categories at `pending`:

```yaml
blueprint: [blueprint name from handoff.blueprint]
skill: test-audit-deliverable
output_dir: /.spec/workspaces/[workspace]/deliverables/testing/qa-reports/
status: in_progress
units:
  - unit_id: universal
    unit_type: universal
    path: checks/universal.md
    status: pending
  - unit_id: quality-criteria
    unit_type: quality-criteria
    path: checks/quality-criteria.md
    status: pending
  - unit_id: category-rules
    unit_type: category-rules
    path: checks/category-rules.md
    status: pending
```

`blueprint` is the top-level key `make-batch-handoffs.sh` requires; copy it from the running handoff's `blueprint` field. `unit_type` equals the check category name and must match `test-check-batch`'s `batch.units` keys (`universal`, `quality-criteria`, `category-rules`). `path` is the unit's check report relative to `output_dir`. `output_dir` is the repo-rooted output directory the manifest's unit `path` values resolve against; required because the manifest no longer lives in the output directory. Check reports land beside the QA report dir; unit `path` values like `checks/universal.md` stay unchanged.

### Step 5: Return Summary

```
CHECK BATCH ASSIGNMENTS COMPUTED
==================================
Categories: 3 (universal, quality-criteria, category-rules)
Batches: 3
Target skill: [target_skill]
```

## Validation Checklist

- [ ] All three check categories included
- [ ] Every batch lists `unit_ids` matching manifest `unit_id` values
- [ ] Manifest has top-level `blueprint:`, `output_dir:`, and `units:` carrying `unit_id`/`unit_type`/`path`/`status`
- [ ] Target skill SKILL.md readable
- [ ] Deliverable paths verified
- [ ] Output paths under `.spec/`
