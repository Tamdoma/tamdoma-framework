---
name: batch/check-batch
parent_skill: test-audit-deliverable
version: "1.0.0"
description: |
  Batch writer for deliverable audit check categories. Processes one
  check category per batch agent (universal, quality-criteria, or category-rules).
inputs:
  required:
    - key: batch_id
      type: number
      description: "Batch identifier"
    - key: manifest_path
      type: path
      description: "Status tracking manifest"
    - key: batch_assignments_path
      type: path
      description: "Immutable batch assignments"
    - key: target_skill
      type: string
      description: "Skill being audited"
    - key: deliverable_paths
      type: array
      description: "Deliverable file paths"
  optional:
    - key: category
      type: string
      description: "Category for rule loading"
    - key: scope
      type: enum
      values: [structure-only, full, principles-only]
      description: "Validation depth"
outputs:
  - key: findings
    type: path
    description: "Per-category findings written to batch output file"
  - key: manifest
    type: path
    description: "Updated manifest with category status"
  - key: log
    type: path
    description: "Batch summary log at handoff.outputs.log_path"
---

# Check Batch Writer

## Purpose

Executes one check category for the deliverable audit. Each batch agent handles a single check category, running all checks within that category against all deliverables.

**Contract:** See `/.claude/skills/_shared/subroutines/batch/batch-writer-base.md`

## Batch Execution Contract

1. **INLINE** — Execute the check category in the current context.
2. **Continue-on-failure** — If a specific check within the category fails to execute, log and continue.
3. **Manifest sync** — Update category status after completion.

## Scope Restriction

**Per-category work only.** Each batch agent runs ONE check category. Cross-category correlation (e.g., severity escalation when multiple categories fail) happens in finalize.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `batch_id` | number | Yes | Batch identifier |
| `manifest_path` | path | Yes | Status tracking manifest |
| `batch_assignments_path` | path | Yes | Immutable batch assignments |
| `target_skill` | string | Yes | Skill being audited |
| `deliverable_paths` | array | Yes | Deliverable file paths |
| `category` | string | No | Category for rule loading |
| `scope` | enum | No | Validation depth |

## Process

### Step 1: Load Batch Assignments

Read batch for `batch_id`, extract `check_category` and `subroutine` path.

### Step 2: Load Shared Context

- Read target skill's SKILL.md (for quality criteria, output spec)
- Read deliverables content
- Load category rule pack (if category-rules batch)

### Step 3: Execute Check Category

```
1. Read manifest — skip if not "pending"
2. Set status → "in_progress"
3. EXECUTE INLINE:
   Load and execute: subroutines/[check_category_subroutine]
   - checks/universal: existence, structure, format checks
   - checks/quality-criteria: good/bad pattern matching
   - checks/category-rules: category-specific rule pack
4. Collect findings with severity (CRITICAL, MAJOR, MINOR, INFO)
5. Write per-category findings to batch output file
6. Set status → "complete"
7. CATCH: set "failed" + continue
```

### Step 4: Write Batch Summary Log

### Step 5: Return

```
DONE
Log: [handoff.outputs.log_path]
```

## Validation Checklist

- [ ] Single check category executed per batch agent
- [ ] No cross-category correlation (finalize handles this)
- [ ] Findings include severity classification
- [ ] Manifest updated after category completes
