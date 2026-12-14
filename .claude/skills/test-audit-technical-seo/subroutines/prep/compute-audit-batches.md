---
name: prep/compute-audit-batches
parent_skill: test-audit-technical-seo
version: "1.0.0"
description: |
  Partitions pages and template types into batches for parallel SEO planning.
  Stages _batch-assignments.candidate.yaml and publishes immutable _batch-assignments.yaml for meta-tag and schema batch agents once both fit checks pass.
inputs:
  required:
    - key: page_plan_path
      type: path
      description: "IA page plan (page-plan.yaml); its routes[] are the planned pages"
    - key: wireframes_path
      type: path
      description: "Wireframes dir, read per route through read-wireframes.ts"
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
    description: "Batch assignments at context/testing/[project]/unit-specs/_batch-assignments.yaml, published after the fit check passes"
  - key: manifest
    type: path
    description: "Initial manifest with all units at pending"
---

# Compute Audit Batches

## Purpose

Reads the page plan and each route's wireframe view to enumerate all pages and template types, then partitions them into batches for parallel meta-tag generation and schema recommendation.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `page_plan_path` | path | Yes | IA page plan; its `routes[]` are the pages |
| `wireframes_path` | path | Yes | Wireframes dir, read per route through the shared reader |
| `output_path` | path | Yes | Output directory for audit deliverables |
| `business_scope` | string | No | LOCAL, NATIONAL, or ECOMMERCE |

## Process

### Step 1: Enumerate Pages and Template Types

1. Read `page_plan_path`. The pages are exactly its `routes[]`.
2. Read each route's template type from its view: `bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes <wireframes_path> --route <route>` prints `template_type`. Expected types — local: HOME, CUSTOM, LOCATION, SERVICE-AREA, SERVICE, SERVICE-LOCATION, SERVICE-AREA-COMBO, SECONDARY; national: HOME, CUSTOM, SOLUTION, INDUSTRY, RESOURCE, SECONDARY; ecommerce: HOME, CUSTOM, PRODUCT, CATEGORY, COLLECTION, BUYING-GUIDE, COMPARISON, FUNCTIONAL, SECONDARY
3. Group pages by template type for schema recommendation batching
4. If zero pages found: `HALT: NO_PAGES_FOR_BATCHING`

### Step 2: Partition Into Batches

Two batch assignment sets:

**Meta-tag batches** (per-page): partition all pages into batches of 3.

**Schema batches** (per-template-type): partition template types into batches. Since template types are few (typically 4-6), this may be a single batch.

```yaml
config:
  parallel_max: 5
  units_per_agent_per_round: 3
  total_pages: [N]
  total_template_types: [T]
  total_batches: [M]
batches:
  - batch_id: 1
    batch_type: meta-tags
    unit_ids: [homepage, about, contact]
    page_count: 3
  - batch_id: 2
    batch_type: schema
    unit_ids: [HOME, SERVICE, LOCATION]
    type_count: 3
```

`unit_ids` is the machine-read key `batch-lane.ts create` joins against manifest `units[].unit_id`. Meta-tag batches list page ids; schema batches list template type names.

### Step 3: Write Files

1. Write the candidate `_batch-assignments.candidate.yaml` to `context/testing/[project]/unit-specs/_batch-assignments.candidate.yaml`
2. Write initial manifest to `context/testing/[project]/unit-specs/manifest.yaml` with all units at `pending`:

```yaml
blueprint: [blueprint name from handoff.blueprint]
skill: test-audit-technical-seo
output_dir: [output_path]
status: in_progress
units:
  - unit_id: homepage
    unit_type: meta-tags
    path: meta-tags/homepage.md
    status: pending
  - unit_id: HOME
    unit_type: schema
    path: schema/home.md
    status: pending
  # ... one meta-tags unit per page, one schema unit per template type
```

`batch-lane.ts create` takes mode, blueprint and phase from the parent phase handoff (the `--parent` below), not from the manifest; keep copying `blueprint` from the running handoff's `blueprint` field for the manifest record. `unit_type` must equal the batch skill's `batch.units` keys: `meta-tags` for page units (consumed by `test-meta-tag-batch`), `schema` for template-type units (consumed by `test-schema-batch`). `path` is the unit's output file relative to `output_path`. `output_dir` is the repo-rooted output directory the manifest's unit `path` values resolve against; required because the manifest no longer lives in the output directory. Set `output_dir` to the repo-rooted `output_path` input value.

### Step 3.5: Size-Check Each Batch Type

This file mixes `batch_type` subsets for two workers, so run `batch-lane.ts fit` once per type with its real worker:

```
bun .claude/skills/_shared/scripts/batch-lane.ts fit [manifest_path] [candidate_assignments_path] test-meta-tag-batch --parent [parent-handoff-path] --batch-type meta-tags
bun .claude/skills/_shared/scripts/batch-lane.ts fit [manifest_path] [candidate_assignments_path] test-schema-batch --parent [parent-handoff-path] --batch-type schema
```

`--batch-type` scopes the check to that subset; partition validation still covers the whole file. On `reason=context-over-limit batch=<id>`: split that batch's units into more batches of the same `batch_type`, rewrite `_batch-assignments.candidate.yaml`, re-run both fits. On `reason=unit-over-limit`, `reason=handoff-over-limit`, `reason=line-over-page`, or any other refusal: remove the candidate, leave an existing `_batch-assignments.yaml` untouched, report to the operator — regrouping cannot fix it. Only when both exits are 0, publish by renaming `_batch-assignments.candidate.yaml` to `_batch-assignments.yaml`. Dispatch then runs `batch-lane.ts create ... --batch-type <t>` once per worker.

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

- [ ] All pages from the page plan accounted for
- [ ] Every batch lists `unit_ids` matching manifest `unit_id` values
- [ ] Manifest has top-level `blueprint:`, `output_dir:`, and `units:` carrying `unit_id`/`unit_type`/`path`/`status`
- [ ] Output paths under `.spec/`
- [ ] Batch sizes within limits
- [ ] `_batch-assignments.candidate.yaml` passed `batch-lane.ts fit --batch-type` for both `meta-tags` and `schema` and was published as `_batch-assignments.yaml`
