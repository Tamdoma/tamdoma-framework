---
name: prep/compute-content-batch-assignments
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Partitions page routes into batches for parallel content extraction.
  Runs AFTER navigation pre-pass completes. Writes immutable
  _content-batch-assignments.yaml for batch agents.
inputs:
  required:
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root"
    - key: component_map
      type: path
      description: "Path to _component-map.json (design-create-components or mockup-analysis)"
  optional:
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory"
    - key: writer_content_path
      type: path
      description: "Path to writer deliverables folder"
outputs:
  - key: content_batch_assignments_path
    type: path
    description: "Path to the generated _content-batch-assignments.yaml file"
---

# Compute Content Batch Assignments

## Purpose

Partitions all page routes needing data extraction into batches sized for parallel execution. This is the prep step for content extraction batching — it runs after the navigation pre-pass (Steps 2.5 and 1.6 of `phases/content-extraction.md`) completes.

## Phase Gate

**BLOCKING:** Navigation pre-pass must be complete before content extraction batching.

Verify:
- [ ] `src/data/shared/navigation.json` exists (navigation extraction complete)
- [ ] Navigation parity check passed (Step 1.6 complete)

If `navigation.json` does not exist: `HALT: PHASE_GATE_FAILED: navigation pre-pass must complete before content extraction batching. Run Steps 2.5 and 1.6 of phases/content-extraction first.`

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Astro project root |
| `composition_maps_path` | path | No | Path to composition maps directory |
| `writer_content_path` | path | No | Path to writer deliverables folder |
| `component_map` | path | Yes | Path to _component-map.json |

## Process

### Step 1: Enumerate Page Routes

Discover all pages needing content extraction:

1. If `composition_maps_path` provided:
   - Read `custom/*.json` files → extract page slugs for CUSTOM pages
   - Read `templates/*.json` files → extract page slugs for template pages
   - Identify SECONDARY pages (no composition map → single prose block)
2. If `writer_content_path` provided:
   - Read `manifest.yaml` → extract all page entries with `status: complete`
3. Fallback: extract page routes from `component_map`

Collect into list with `page_id` (slug) and `page_type` (custom/template-name/secondary) per item.

### Step 2: Read Parallel Config

Read from SKILL.md frontmatter:
- `parallel_max`: 2 (from skill config)
- `units_per_agent_per_round`: 8

### Step 3: Partition Into Batches

Batch distribution:

```
batch_size = units_per_agent_per_round  # 8
total_batches = ceil(total_pages / batch_size)

FOR each page (index i):
  batch_id = (i % total_batches) + 1
  Assign page to batch[batch_id]
```

### Step 4: Write `_content-batch-assignments.yaml`

Write to `/.spec/workspaces/[workspace]/context/development/[project]/_content-batch-assignments.yaml`:

```yaml
config:
  parallel_max: 2
  units_per_agent_per_round: 8
  total_pages: [N]
  total_batches: [M]
  phase: content-extraction
batches:
  - batch_id: 1
    unit_ids: [homepage, about, contact]
    page_ids: [homepage, about, contact]
    page_count: 3
  - batch_id: 2
    unit_ids: [services-plumbing, services-electrical]
    page_ids: [services-plumbing, services-electrical]
    page_count: 2
rounds:
  - round_number: 1
    batch_ids: [1, 2]
    pages_in_round: [N]
```

`unit_ids` is the machine-read key `make-batch-handoffs.sh` joins against manifest `units[].unit_id`; `page_ids` stays as human-readable context.

**This file is IMMUTABLE after creation.**

**Path constraint:** Output must be under `.spec/` to satisfy containment enforcement.

### Step 4.5: Write Manifest

Write `manifest.yaml` to `output_path` in the manifest contract `make-batch-handoffs.sh` requires:

```yaml
blueprint: [blueprint name from handoff.blueprint]
skill: dev-build-astro
status: in_progress
units:
  - unit_id: homepage
    unit_type: page
    path: src/data/pages/homepage.ts
    status: pending
  # ... one unit per page
```

`blueprint` is the top-level key `make-batch-handoffs.sh` requires; copy it from the running handoff's `blueprint` field. `unit_type` must equal `dev-extract-batch`'s `batch.units` key: `page`. `path` is the unit's extracted data file relative to `output_path`.

### Step 5: Return Summary

```
CONTENT BATCH ASSIGNMENTS COMPUTED
===================================
Total pages: [N]
Total batches: [M]
Total rounds: [R]
Path: /.spec/workspaces/[workspace]/context/development/[project]/_content-batch-assignments.yaml
Navigation pre-pass: verified
```

## Validation Checklist

- [ ] `navigation.json` exists (phase gate passed)
- [ ] All page routes accounted for in batch assignments
- [ ] `_content-batch-assignments.yaml` written under `.spec/` with `unit_ids` on every batch
- [ ] `manifest.yaml` written with top-level `blueprint:` and `units:` carrying `unit_id`/`unit_type: page`/`path`/`status`
- [ ] Batch sizes do not exceed `units_per_agent_per_round`
- [ ] Zero-page case handled with HALT + diagnostics
