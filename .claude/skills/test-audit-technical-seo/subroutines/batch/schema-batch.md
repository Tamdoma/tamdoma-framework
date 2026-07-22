---
name: batch/schema-batch
parent_skill: test-audit-technical-seo
version: "1.0.0"
description: |
  Batch writer for per-template-type schema recommendation. Processes
  JSON-LD structured data templates for a batch of template types.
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
      description: "IA deliverable"
  optional:
    - key: business_scope
      type: string
      description: "LOCAL, NATIONAL, or ECOMMERCE"
outputs:
  - key: schema_templates
    type: object
    description: "Per-template-type JSON-LD structured data recommendations"
  - key: manifest
    type: path
    description: "Updated manifest with template type statuses"
  - key: log
    type: path
    description: "Batch summary log at handoff.outputs.log_path"
---

# Schema Batch Writer

## Purpose

Generates JSON-LD structured data recommendations for a batch of template types. Each template type is processed independently — cross-template validation happens in finalize.

**Contract:** See `/.claude/skills/_shared/subroutines/batch/batch-writer-base.md`

## Batch Execution Contract

1. **INLINE** — Execute each template type's schema generation in the current context.
2. **Continue-on-failure** — Mark failed types in manifest, continue.
3. **Manifest sync** — Update after each template type.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `batch_id` | number | Yes | Batch identifier |
| `manifest_path` | path | Yes | Status tracking manifest |
| `batch_assignments_path` | path | Yes | Immutable batch assignments |
| `ia_path` | path | Yes | IA deliverable |
| `business_scope` | string | No | LOCAL, NATIONAL, or ECOMMERCE |

## Process

### Step 1: Load Batch Assignments

Read batch for `batch_id`, extract `template_types`.

### Step 2: Load Shared Context

Read IA and business scope context once.

### Step 3: Process Each Template Type

```
FOR each template_type in this batch:
  1. Read manifest — skip if not "pending"
  2. Set status → "in_progress"
  3. EXECUTE INLINE:
     Follow planning/schema-recommendation.md:
     - Apply self-contained page architecture
     - Generate JSON-LD template for this type
     - Apply PLB/SAB applicability matrix
     - Validate @id references resolve on-page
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

- [ ] No Agent spawns for individual template types
- [ ] Self-contained page architecture applied per type
- [ ] @id references validated within each template
- [ ] Manifest updated after each type
