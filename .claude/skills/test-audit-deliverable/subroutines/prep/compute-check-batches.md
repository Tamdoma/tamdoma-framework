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
    description: "Batch assignments at .spec/testing/_batch-assignments.yaml"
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
  parallel_max: 3
  total_categories: 3
  total_batches: 3
batches:
  - batch_id: 1
    check_category: universal
    subroutines: [checks/universal]
  - batch_id: 2
    check_category: quality-criteria
    subroutines: [checks/quality-criteria]
  - batch_id: 3
    check_category: category-rules
    subroutines: [checks/category-rules]
```

### Step 3: Load Shared Context for Batch Agents

Pre-read and cache for distribution to batch agents:
1. Read target skill's SKILL.md for quality criteria and output spec
2. Infer category from `target_skill` prefix if not provided
3. Verify deliverable paths exist

### Step 4: Write Files

1. Write `_batch-assignments.yaml` under `.spec/testing/`
2. Write initial manifest with 3 categories at `pending`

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
- [ ] Target skill SKILL.md readable
- [ ] Deliverable paths verified
- [ ] Output paths under `.spec/`
