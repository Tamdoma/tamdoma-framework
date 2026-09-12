---
name: prep/compute-audit-batches
parent_skill: test-audit-technical-seo
version: "1.0.0"
description: |
  Partitions pages and template types into batches for parallel SEO planning.
  Writes immutable _batch-assignments.yaml for meta-tag and schema batch agents.
inputs:
  required:
    - key: ia_path
      type: path
      description: "Path to IA deliverable"
    - key: output_path
      type: path
      description: "Output directory for audit deliverables"
  optional:
    - key: business_scope
      type: string
      description: "LOCAL, NATIONAL, or ECOMMERCE"
outputs:
  - key: batch_assignments
    type: path
    description: "Batch assignments at .spec/testing/_batch-assignments.yaml"
  - key: manifest
    type: path
    description: "Initial manifest with all units at pending"
---

# Compute Audit Batches

## Purpose

Reads the IA deliverable to enumerate all pages and template types, then partitions them into batches for parallel meta-tag generation and schema recommendation.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `ia_path` | path | Yes | Path to IA deliverable |
| `output_path` | path | Yes | Output directory for audit deliverables |
| `business_scope` | string | No | LOCAL, NATIONAL, or ECOMMERCE |

## Process

### Step 1: Enumerate Pages and Template Types

1. Read IA deliverable at `ia_path`
2. Extract all pages with their template types (HOME, LOCATION, SERVICE, SERVICE-LOCATION, CUSTOM, SECONDARY)
3. Group pages by template type for schema recommendation batching
4. If zero pages found: `HALT: NO_PAGES_FOR_BATCHING`

### Step 2: Partition Into Batches

Two batch assignment sets:

**Meta-tag batches** (per-page): partition all pages into batches of 3.

**Schema batches** (per-template-type): partition template types into batches. Since template types are few (typically 4-6), this may be a single batch.

```yaml
config:
  parallel_max: 2
  units_per_agent_per_round: 3
  total_pages: [N]
  total_template_types: [T]
  total_batches: [M]
batches:
  - batch_id: 1
    batch_type: meta-tags
    page_ids: [homepage, about, contact]
    page_count: 3
  - batch_id: 2
    batch_type: schema
    template_types: [HOME, SERVICE, LOCATION]
    type_count: 3
```

### Step 3: Write Files

1. Write `_batch-assignments.yaml` under `.spec/testing/`
2. Write initial manifest with all units at `pending`

### Step 4: Return Summary

```
AUDIT BATCH ASSIGNMENTS COMPUTED
=================================
Total pages: [N]
Template types: [T]
Meta-tag batches: [M1]
Schema batches: [M2]
```

## Validation Checklist

- [ ] All pages from IA accounted for
- [ ] Output paths under `.spec/`
- [ ] Batch sizes within limits
