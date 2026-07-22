---
name: batch/meta-tag-batch
parent_skill: test-audit-technical-seo
version: "1.0.0"
description: |
  Batch writer for per-page meta tag generation. Processes title tags and
  meta descriptions for a batch of pages. Page-local work only.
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
    - key: ia_path
      type: path
      description: "IA deliverable for page data"
outputs:
  - key: meta_tags
    type: object
    description: "Per-page meta tag entries (title tag and meta description)"
  - key: manifest
    type: path
    description: "Updated manifest with page statuses"
  - key: log
    type: path
    description: "Batch summary log at handoff.outputs.log_path"
---

# Meta Tag Batch Writer

## Purpose

Generates title tags and meta descriptions for a batch of pages assigned by the prep subroutine. Each page is processed independently — no cross-page deduplication during batch execution.

**Contract:** See `/.claude/skills/_shared/subroutines/batch/batch-writer-base.md`

## Batch Execution Contract

1. **INLINE** — Execute each page's meta tag generation in the current context.
2. **Continue-on-failure** — Mark failed pages in manifest, continue.
3. **Manifest sync** — Update after each page.

## Scope Restriction

**Per-page work only.** Cross-page deduplication (e.g., ensuring no two pages share the same title) happens in finalize.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `batch_id` | number | Yes | Batch identifier |
| `manifest_path` | path | Yes | Status tracking manifest |
| `batch_assignments_path` | path | Yes | Immutable batch assignments |
| `ia_path` | path | Yes | IA deliverable for page data |

## Process

### Step 1: Load Batch Assignments

Read `_batch-assignments.yaml`, find batch for `batch_id`, extract `page_ids`.

### Step 2: Load Shared Context

Read IA deliverable once for all pages in this batch.

### Step 3: Process Each Page

```
FOR each page_id in this batch:
  1. Read manifest — skip if not "pending"
  2. Set status → "in_progress"
  3. EXECUTE INLINE:
     Follow planning/meta-tag-generation.md:
     - Generate title tag per format table (50-60 chars)
     - Generate meta description per format patterns (150-160 chars)
     - Output per-page meta tag entry
  4. Set status → "complete"
  5. CATCH: set "failed" + continue
```

### Step 4: Write Batch Summary Log

### Step 5: Return

```
DONE
Log: [handoff.outputs.log_path]
```

## Validation Checklist

- [ ] No Agent spawns for individual pages
- [ ] No cross-page deduplication (finalize handles this)
- [ ] Manifest updated after each page
- [ ] Title tags within 50-60 char range
- [ ] Meta descriptions within 150-160 char range
