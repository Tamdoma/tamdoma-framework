---
name: batch/content-extraction-batch
parent_skill: dev-build-astro
version: "1.0.0"
handoff_output_mode: log-only
description: |
  Batch writer for content extraction. Processes a batch of page routes
  sequentially, extracting page-local content to JSON data files.
  Bounded parallelization — inline execution, no Agent spawns.
inputs:
  required:
    - key: batch_id
      type: number
      description: "Which batch this agent processes"
    - key: manifest_path
      type: path
      description: "Path to content manifest for status tracking"
    - key: batch_assignments_path
      type: path
      description: "Path to immutable _content-batch-assignments.yaml"
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root"
    - key: component_map
      type: object
      description: "Component map from mockup-analysis"
  optional:
    - key: composition_maps_path
      type: path
      description: "Composition maps directory"
    - key: writer_content_path
      type: path
      description: "Writer deliverables folder"
outputs:
  - key: log_path
    type: path
    description: "Path to the batch summary log"
---

# Content Extraction Batch Writer

## Purpose

Processes a batch of page routes assigned by `prep/compute-content-batch-assignments`. Each batch agent extracts page-local content to JSON data files. This is page-local work only — no shared artifact writes.

**Contract:** See `/.claude/skills/_shared/subroutines/batch/batch-writer-base.md`

## Batch Execution Contract

1. **INLINE** — Execute each page extraction in the current context. Do NOT spawn Agent tools.
2. **Continue-on-failure** — Mark failed pages in manifest, continue to next page.
3. **Manifest sync** — Update manifest after each page completes or fails.

## Scope Restriction

**Page-local work ONLY.** Each unit reads page route info and extracts content to its own data file. The following are FORBIDDEN during batch execution:

| Operation | Allowed? | Reason |
|-----------|----------|--------|
| Write `src/data/pages/<route>.json` | Yes | Per-page output (unit-local) |
| Write `src/data/<family>/<slug>.ts` | Yes | Per-route-family output (unit-local) |
| Read `src/data/shared/navigation.json` | Yes | Read-only shared context |
| Read `src/data/shared/meta-lookup.json` | Yes | Read-only shared context |
| Read composition maps | Yes | Read-only input |
| Read writer content | Yes | Read-only input |
| Write `src/data/shared/navigation.json` | **NO** | Shared artifact — pre-pass only |
| Write `src/data/shared/meta-lookup.json` | **NO** | Shared artifact — pre-pass only |
| Write `src/data/shared/team-directory.json` | **NO** | Shared artifact — finalize only |
| Write `src/data/locations/<slug>.ts` providers | **NO** | Cross-page — finalize only |
| Write `src/data/services/<slug>.ts` gallery | **NO** | Cross-page — finalize only |
| Execute `phases/media-asset-integration` | **NO** | Shared writes — finalize only |
| Execute `phases/team-data-integration` | **NO** | Shared writes — finalize only |
| Spawn Agent for individual pages | **NO** | Inline execution only |

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `batch_id` | number | Yes | Which batch this agent processes |
| `manifest_path` | path | Yes | Path to content manifest for status tracking |
| `batch_assignments_path` | path | Yes | Path to immutable `_content-batch-assignments.yaml` |
| `output_path` | path | Yes | Astro project root |
| `composition_maps_path` | path | No | Composition maps directory |
| `writer_content_path` | path | No | Writer deliverables folder |
| `component_map` | object | Yes | Component map from mockup-analysis |

## Process

### Step 1: Load Batch Assignments

1. Read `_content-batch-assignments.yaml` from `batch_assignments_path`
2. Find batch entry for `batch_id`
3. If not found: `HALT: BATCH_NOT_FOUND: batch_id=[N]`
4. Extract `page_ids` array

**`_content-batch-assignments.yaml` is IMMUTABLE — do not modify.**

### Step 2: Load Shared Context (Once)

Read shared context at batch start (not per-page):
- `src/data/shared/navigation.json` (read-only)
- `src/data/shared/meta-lookup.json` (read-only, when present)
- Composition maps index (if `composition_maps_path` provided)
- Writer content manifest (if `writer_content_path` provided)

### Step 3: Process Each Page

```
FOR each page_id in this batch:
  1. Read manifest — if status != "pending", SKIP
  2. Set status → "in_progress" in manifest
  3. EXECUTE INLINE:
     ┌──────────────────────────────────────────────┐
     │ Follow content-extraction Steps 1-4:         │
     │  1. Determine content authority for page      │
     │  2. Extract content to per-page JSON/TS file  │
     │  3. Integrate writer content (if applicable)  │
     │  4. Verify content coverage for this page     │
     │                                               │
     │ Output: src/data/pages/<route>.json           │
     │    or:  src/data/<family>/<slug>.ts            │
     │                                               │
     │ DO NOT: write to shared/ artifacts            │
     │ DO NOT: run media/team integration            │
     └──────────────────────────────────────────────┘
  4. Set status → "complete" in manifest
  5. CATCH error:
     - Set status → "failed" + reason
     - CONTINUE to next page
```

For Step 2, normalize the page route with the same rule as `phases/content-extraction`: lowercasing, stripping fragments, retaining the leading slash, and trimming trailing slashes except `/`. Apply the Step 2 absolute-authority rule from `phases/content-extraction` using the read-only `src/data/shared/meta-lookup.json` when a normalized route match exists; do not duplicate override logic here and do not write shared artifacts.

### Step 4: Write Batch Summary Log

Write to `handoff.outputs.log_path`:

```markdown
# Content Extraction Batch [batch_id] Summary

- **Batch ID:** [N]
- **Pages assigned:** [count]
- **Completed:** [count]
- **Failed:** [count]
- **Skipped:** [count]

## Page Results

| Page ID | Status | Output File |
|---------|--------|-------------|
| homepage | complete | src/data/pages/home.json |
| about | complete | src/data/pages/about.json |
```

### Step 5: Return

```
DONE
Log: [handoff.outputs.log_path]
```

## Validation Checklist

- [ ] `_content-batch-assignments.yaml` never modified
- [ ] No Agent spawns for individual pages
- [ ] Manifest updated after each page
- [ ] Failed pages do not abort batch
- [ ] No writes to `navigation.json`, `team-directory.json`, or shared artifacts
- [ ] No execution of `media-asset-integration` or `team-data-integration`
- [ ] Per-page data files created at correct paths
- [ ] Log written, return is `DONE\nLog: [path]`
