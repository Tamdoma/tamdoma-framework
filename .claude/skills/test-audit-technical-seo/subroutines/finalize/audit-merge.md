---
name: finalize/audit-merge
parent_skill: test-audit-technical-seo
version: "1.0.0"
description: |
  Merges per-page meta tag and per-template schema batch outputs into
  final SEO planning deliverables. Handles cross-page deduplication.
inputs:
  required:
    - key: manifest_path
      type: path
      description: "Status tracking manifest"
    - key: output_path
      type: path
      description: "Deliverables output directory"
    - key: ia_path
      type: path
      description: "IA deliverable"
  optional:
    - key: business_scope
      type: string
      description: "LOCAL, NATIONAL, or ECOMMERCE"
outputs:
  - key: meta_mapping
    type: path
    description: "meta-mapping.md with title and description for all pages"
  - key: schema_recommendations
    type: path
    description: "schema-recommendations.md with JSON-LD templates per page type"
  - key: content_cluster_map
    type: path
    description: "content-cluster-map.md pillar-spoke link map (national scope only)"
  - key: log
    type: path
    description: "Execution log at handoff.outputs.log_path"
---

# Audit Merge (Finalize)

## Purpose

Aggregates batch outputs into the final SEO planning deliverables:
- `meta-mapping.md` — Title and description for all pages
- `schema-recommendations.md` — JSON-LD templates per page type
- `content-cluster-map.md` — Pillar-spoke link map (national scope only)

Handles cross-page deduplication and cross-template validation that cannot happen during batch execution.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `manifest_path` | path | Yes | Status tracking manifest |
| `output_path` | path | Yes | Deliverables output directory |
| `ia_path` | path | Yes | IA deliverable |
| `business_scope` | string | No | LOCAL, NATIONAL, or ECOMMERCE |

## Process

### Step 1: Verify Batch Completion

1. Read manifest — verify no units are `pending` or `in_progress`
2. Count completed vs failed
3. If any still pending: `HALT: BATCH_INCOMPLETE`

### Step 2: Aggregate Meta Tags

1. Collect all per-page meta tag outputs from batch agents
2. **Cross-page deduplication:** Verify no two pages share the same title tag. If duplicates found, differentiate by adding location/service qualifiers.
3. Write unified `meta-mapping.md` with all pages

### Step 3: Aggregate Schema Recommendations

1. Collect all per-template-type schema outputs
2. **Cross-template validation:** Verify `@id` reference conventions are consistent across all templates (same organization entity ID, consistent reference patterns)
3. Write unified `schema-recommendations.md`

### Step 4: Content Cluster Map (National Scope Only)

If `business_scope` is NATIONAL:
1. Build pillar-spoke link map from IA page relationships
2. Write `content-cluster-map.md`

### Step 5: Return

```
DONE
Log: [handoff.outputs.log_path]
```

## Validation Checklist

- [ ] All batch pages verified complete before merging
- [ ] No duplicate title tags across pages
- [ ] Schema @id conventions consistent across templates
- [ ] `meta-mapping.md` covers all pages
- [ ] `schema-recommendations.md` covers all template types
