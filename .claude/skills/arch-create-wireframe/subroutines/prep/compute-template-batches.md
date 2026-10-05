---
name: prep/compute-template-batches
parent_skill: arch-create-wireframe
version: "1.0.0"
description: |
  Partitions template types into batches for parallel wireframe building.
  Runs AFTER research completes. Research stays sequential — only
  definition and pattern steps are parallelized.
inputs:
  required:
    - key: output_path
      type: path
      description: "Wireframe deliverables directory"
    - key: template_types
      type: array
      description: "Template types from IA extraction"
    - key: section_research_path
      type: path
      description: "Path to _section-research.yaml"
outputs_written:
  - path: "[manifest_path]"
    description: "Initial manifest at context/architecture/[project]/unit-specs/manifest.yaml"
outputs:
  - key: batch_assignments
    type: path
    description: "Batch assignments at context/architecture/[project]/unit-specs/_batch-assignments.yaml, published after the fit check passes"
  - key: manifest
    type: path
    description: "Initial manifest with all template types at pending"
---

# Compute Template Batches

## Purpose

Partitions template types into batches for parallel wireframe building. This runs AFTER `research/page-section-intelligence` completes (single sequential invocation for all template types). Only the definition and pattern-referencing steps are parallelized per template type.

## Phase Gate

**BLOCKING:** Research must be complete before template batching.

Verify:
- [ ] `_section-research.yaml` exists in the wireframe output directory
- [ ] Research status is `complete`, `degraded`, or `domain_only` (not absent)

If `_section-research.yaml` does not exist: `HALT: PHASE_GATE_FAILED: research/page-section-intelligence must complete before template batching.`

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Wireframe deliverables directory |
| `template_types` | array | Yes | Template types from IA extraction |
| `section_research_path` | path | Yes | Path to `_section-research.yaml` |

## Process

### Step 1: Read Research Artifact

1. Read `_section-research.yaml`
2. For each template type, extract its research slice (consensus, IA gaps, opportunities, anti-patterns, recommended order)
3. If any template type has no research data: note as `degraded` for that type

### Step 2: Partition Template Types

```yaml
config:
  parallel_max: 5
  units_per_agent_per_round: 8
  total_templates: [T]
  total_batches: [M]
batches:
  - batch_id: 1
    unit_ids: [HOME, SERVICE, LOCATION]
    type_count: 3
  - batch_id: 2
    unit_ids: [SERVICE-LOCATION, CUSTOM, SECONDARY]
    type_count: 3
```

`unit_ids` is the machine-read key `batch-lane.ts create` joins against manifest `units[].unit_id`; each entry is a manifest `unit_id` — the plain template type name for single-stem rows, `<template_type>/<wireframe_stem>` for split rows.

Since template types are typically 4-6, this often results in a single batch.

### Step 3: Write Files

1. Write the candidate `_batch-assignments.candidate.yaml` to `context/architecture/[project]/unit-specs/_batch-assignments.candidate.yaml`
2. Write initial manifest to `context/architecture/[project]/unit-specs/manifest.yaml` with all template types at `pending`. Each manifest row carries `unit_id` (the template type name), `unit_type: template-type`, `path` (`wireframes/<wireframe_stem>.md` relative to `output_path`), `template_type` for IA/research lookup, `wireframe_stem` for public markdown plus sidecar paths, and `research_path` (repo-rooted `_section-research.yaml`). A template type the IA splits into several stems produces one `units[]` row per stem; split rows share `template_type` and use `unit_id` `<template_type>/<wireframe_stem>`, while single-stem rows keep the plain template type as `unit_id`.

```yaml
blueprint: [blueprint name from handoff.blueprint]
skill: arch-create-wireframe
output_dir: [output_path]
status: in_progress
units:
  - unit_id: SERVICE-LOCATION
    unit_type: template-type
    path: wireframes/service-location.md
    template_type: SERVICE-LOCATION
    wireframe_stem: service-location
    research_path: "[repo-rooted path to _section-research.yaml]"
    status: pending
```

`blueprint` is the top-level key `batch-lane.ts create` requires; copy it from the running handoff's `blueprint` field. `unit_type` must equal `arch-template-build-batch`'s `batch.units` key: `template-type`. `output_dir` is the repo-rooted output directory the manifest's unit `path` values resolve against; required because the manifest no longer lives in the output directory. Set `output_dir` to the repo-rooted `output_path` input value.

`research_path` is the repo-rooted path to `_section-research.yaml`. Consumed by the injected subroutine's research slice for the unit's `template_type`.

### Step 3.5: Check Batch Fit

Run `bun .claude/skills/_shared/scripts/batch-lane.ts fit [manifest_path] [candidate_assignments] arch-template-build-batch` (check only, writes nothing; pass `--objective`, `--log-dir`, `--phase`, `--id-prefix`, `--round` when the subroutine already knows the create-time values). Manifest and assignments both live at `context/architecture/[project]/unit-specs/`; the candidate is the `_batch-assignments.candidate.yaml` staged in Step 3.

- Exit 0 (`batch=<id> pages=<n> size=<n>` per batch): publish the assignments by renaming `_batch-assignments.candidate.yaml` to `_batch-assignments.yaml`; the published file is final.
- `reason=context-over-limit batch=<id>`: split that batch's template-type units into more batches, rewrite `_batch-assignments.candidate.yaml`, re-run `fit`.
- `reason=unit-over-limit unit=<id>`, `reason=handoff-over-limit`, `reason=line-over-page`, or any other refusal: not fixable by regrouping — remove the candidate, leave an existing `_batch-assignments.yaml` untouched, report to the operator.

### Step 4: Return Summary

```
TEMPLATE BATCH ASSIGNMENTS COMPUTED
=====================================
Total templates: [T]
Total batches: [M]
Research status: complete
```

## Validation Checklist

- [ ] `_section-research.yaml` exists (phase gate passed)
- [ ] All template types accounted for
- [ ] Manifest has top-level `blueprint:`, `output_dir:`, and `units:` rows carrying `unit_id`, `unit_type: template-type`, `path`, `template_type`, mapped `wireframe_stem`, and `research_path` — one row per emitted stem, with split stems using `unit_id` `<template_type>/<wireframe_stem>`
- [ ] Every batch lists `unit_ids` matching manifest `unit_id` values
- [ ] `_batch-assignments.candidate.yaml` passed `batch-lane.ts fit` (exit 0) and was published as `_batch-assignments.yaml`
- [ ] Output paths under `.spec/`
