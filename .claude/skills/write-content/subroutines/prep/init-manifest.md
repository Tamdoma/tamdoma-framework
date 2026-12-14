---
name: prep/init-manifest
parent_skill: write-content
version: "1.0.0"
description: |
  Initializes manifest.yaml with all units in pending status.
  Creates tracking file for parallel unit execution.
inputs:
  required:
    - key: spec_path
      type: path
      description: "Path to unit spec files (from extract-unit-specs)"
    - key: output_path
      type: path
      description: "Where to write manifest and deliverables"
    - key: project
      type: string
      description: "Project identifier"
    - key: batch_assignments_path
      type: path
      description: "Path to _batch-assignments.candidate.yaml (staged by extract-unit-specs); the published _batch-assignments.yaml in rewrite mode"
  optional:
    - key: rewrite_unit_ids
      type: array
      description: "Unit ids re-specced in rewrite mode; units[], batching and _batch-assignments.yaml stay untouched unless the handoff also carries retire_unit_ids or add_unit_ids"
    - key: retire_unit_ids
      type: array
      description: "Unit ids the rewrite retires; passed to batch-lane.ts reconcile as --retire"
    - key: add_unit_ids
      type: array
      description: "Unit ids the rewrite adds; passed to batch-lane.ts reconcile as --add [spec_path]/[id].yaml"
outputs:
  - key: manifest
    type: path
    description: "Manifest file at [output_path]/manifest.yaml"
  - key: output_directories
    type: path
    description: "Created output directories for deliverables"
outputs_written:
  - path: "[spec_output_path]/_batch-assignments.yaml"
    description: "Published batch assignments, renamed from _batch-assignments.candidate.yaml after the batch-lane fit check passes in a full prep; in rewrite mode it changes only through the reconcile call"
---

# Initialize Manifest

## Purpose

Creates the `manifest.yaml` file that tracks page completion status. Enables verification, progress tracking, and QA validation.

## When to Use

- After `prep/extract-unit-specs` completes
- Before spawning parallel page writer Tasks
- At the start of content writing phase

## Input

**Required:**
- `spec_path`: Path to unit spec files (from extract-unit-specs)
- `output_path`: Where to write manifest and deliverables
- `project`: Project identifier
- `batch_assignments_path`: Path to `_batch-assignments.candidate.yaml` (from extract-unit-specs), or the published `_batch-assignments.yaml` in rewrite mode

**Optional:**
- `rewrite_unit_ids`: Unit ids re-specced in rewrite mode (see Rewrite Mode)
- `retire_unit_ids`: Unit ids the rewrite retires (see Rewrite Mode)
- `add_unit_ids`: Unit ids the rewrite adds (see Rewrite Mode)

## Process

### Rewrite Mode

When the handoff carries `rewrite_unit_ids`, `retire_unit_ids` or `add_unit_ids`, the handoff passes the published `_batch-assignments.yaml` as `batch_assignments_path`, and Steps 1-4.5 do not run:

1. Read the existing `[output_path]/manifest.yaml`. When it is missing, stop and report that a full prep run is needed. Rewrite mode never creates a manifest.
2. For each `rewrite_unit_ids` unit that already has a manifest row, compare its spec `inputs.voice.sources` with the leading entries of its manifest row's `source_paths`: the row's first `len(inputs.voice.sources)` entries must equal `inputs.voice.sources` in order. On any difference, `HALT: REWRITE_SOURCES_CHANGED` naming the units, and write nothing. A changed voice-source list is a whole-site change and needs a full prep run. Entries after the voice prefix (voc research path, record paths) never trigger the halt: a rewrite re-specs them.
3. Set the top-level `rewrite: { unit_ids: [<rewrite_unit_ids>], prep_run: <prep handoff id> }`, using `[]` when `rewrite_unit_ids` is absent and replacing an earlier mark. Leave `units[]`, `batching` and every other key unchanged, and write the manifest back. Step 4's reconcile call owns inventory and assignment updates. At dispatch, `batch-lane.ts rewrite --units` refreshes `source_paths` for the selected rows from the current specs and saves the same paths for later repairs once the handoffs pass validation and fit.
4. When `retire_unit_ids` or `add_unit_ids` carry ids, run `bun .claude/skills/_shared/scripts/batch-lane.ts reconcile [output_path]/manifest.yaml [batch_assignments_path] --skill write-batch` with `--retire <comma-separated retire_unit_ids>` when that list is non-empty and `--add <comma-separated spec paths>` when `add_unit_ids` is non-empty, each `--add` value `[spec_path]/[id].yaml` for one `add_unit_ids` entry. A flag with no ids is omitted. Reconcile prints the added unit ids then the surviving rewrite-mark ids: the printed ids are the dispatch set for `batch-lane.ts rewrite --units`, and an empty printed set (a retire-only change) means the caller skips `batch-lane.ts rewrite --units`. A reconcile refusal writes nothing; report its output and stop. Without retire or add ids the dispatch set is `rewrite_unit_ids`.
5. Step 5 prints the `rewrite` mark and the dispatch set in place of the batching and directory lines.

The mark is top level because `requestIdFor` in `unit-outcomes.ts` hashes only `blueprint`, `output_dir` and `units`, so untouched units keep their current outcome records.

### Step 1: Collect Unit Inventory

Read all unit spec files from `spec_path`:

1. Glob for `*.yaml` files (excluding `internal-links.yaml`, `_batch-assignments.yaml`, and `_batch-assignments.candidate.yaml`)
2. Parse each spec
3. Extract: `unit_id`, `unit_type`, `output_relpath`, `route`, `title`, `inputs.voice.sources`, `inputs.voc.research_path`, `inputs.record_paths`

### Step 2: Build Manifest

Read `_batch-assignments.candidate.yaml` (from extract-unit-specs) to populate batch fields.

```yaml
blueprint: "[blueprint name from handoff.blueprint]"
project: "[project-name]"
created: "[YYYY-MM-DD]"
updated: "[YYYY-MM-DD]"
skill: write-content
status: in_progress
total_units: [N]

# Batching configuration (from _batch-assignments.candidate.yaml)
batching:
  parallel_max: 5              # From SKILL.md parallel_max
  total_batches: [M]           # ceil(total_units / units_per_agent_per_round)

units:
  - unit_id: homepage
    unit_type: core-homepage
    path: core-pages/homepage.md
    spec_path: "[repo-rooted path to this unit's spec YAML under the spec_path input directory]"
    source_paths: ["[spec inputs.voice.sources, in order]", "[spec inputs.voc.research_path, when not null]", "[spec inputs.record_paths, in order]"]
    route: /
    title: "[Business] - [Service] in [Location]"
    status: pending
    batch_id: 1                # From _batch-assignments.candidate.yaml
    batch_sequence: 0          # Sequence within batch (0-based)
  - unit_id: about
    unit_type: core-about
    path: core-pages/about.md
    spec_path: "[repo-rooted path to this unit's spec YAML under the spec_path input directory]"
    source_paths: ["[spec inputs.voice.sources, in order]", "[spec inputs.voc.research_path, when not null]", "[spec inputs.record_paths, in order]"]
    route: /about
    title: "About [Business]"
    status: pending
    batch_id: 2
    batch_sequence: 0
  - unit_id: "[service-slug]"
    unit_type: service-page
    path: service-pages/[slug].md
    spec_path: "[repo-rooted path to this unit's spec YAML under the spec_path input directory]"
    source_paths: ["[spec inputs.voice.sources, in order]", "[spec inputs.voc.research_path, when not null]", "[spec inputs.record_paths, in order]"]
    route: /[slug]
    title: "[Service] in [Location]"
    status: pending
    batch_id: 3
    batch_sequence: 0
  # ... all units with batch_id and batch_sequence from _batch-assignments.candidate.yaml
```

`spec_path` is the repo-rooted path to the unit's spec YAML under the `spec_path` input directory. Consumed by the `write-batch` turn-1 read and the `units/*.md` `unit_spec_path` input.

`source_paths` is written on every unit. It lists that unit's spec `inputs.voice.sources` in the same order, then `inputs.voc.research_path` when it is not null, then `inputs.record_paths` in order, deduplicated. When the operator approved writing without customer words, `voc.research_path` is null and contributes nothing. It is `[]` only when both the neutral draft and the no-customer-words approvals apply and `record_paths` is empty. The `write-batch` turn-1 read loads every entry whole: voice sources, customer words, and the business records the unit's facts live in.

### Step 3: Create Output Directories

Create directories based on scope (only create directories for unit types present in manifest):

**Always (all scopes):**
- `[output_path]/core-pages/`
- `[output_path]/legal-pages/`
- `[output_path]/custom-pages/`

**Local scope:**
- `[output_path]/service-pages/`
- `[output_path]/location-pages/`

**National scope:**
- `[output_path]/solution-pages/`
- `[output_path]/industry-pages/`
- `[output_path]/resource-pages/`
- `[output_path]/case-study-pages/`
- `[output_path]/pricing-pages/`

**Ecommerce scope:**
- `[output_path]/product-pages/`
- `[output_path]/category-pages/`
- `[output_path]/buying-guides/`
- `[output_path]/comparison-pages/`
- `[output_path]/commerce-functional/`

**Hybrid (`has_ecommerce=true` with LOCAL or NATIONAL scope):**
Also create ecommerce directories in addition to scope-specific ones:
- `[output_path]/product-pages/`
- `[output_path]/category-pages/`
- `[output_path]/buying-guides/`
- `[output_path]/comparison-pages/`
- `[output_path]/commerce-functional/`

### Step 4: Write Manifest

Write to `[output_path]/manifest.yaml`

### Step 4.5: Check Batch Fit

Run `bun .claude/skills/_shared/scripts/batch-lane.ts fit [output_path]/manifest.yaml [batch_assignments_path] write-batch --parent [parent-handoff-path]` (check only, writes nothing; pass `--objective`, `--log-dir`, `--id-prefix`, `--round` when the subroutine already knows the create-time values). `[batch_assignments_path]` names the staged candidate `_batch-assignments.candidate.yaml`, not the canonical file.

- Exit 0 (`batch=<id> pages=<n> size=<n>` per batch): publish by renaming the candidate to `_batch-assignments.yaml`; the published file is final and becomes immutable.
- `reason=context-over-limit batch=<id>`: split that batch's same-type units into more batches, rewrite `_batch-assignments.candidate.yaml` (this subroutine reads it and owns it until the check passes), refresh the manifest batch fields, re-run `fit`.
- `reason=unit-over-limit unit=<id>`, `reason=handoff-over-limit`, `reason=line-over-page`, or any other refusal: not fixable by regrouping — remove the candidate, leave an existing `_batch-assignments.yaml` untouched, report to the operator.

### Step 5: Confirm Creation

```
MANIFEST INITIALIZED
====================
Path: [output_path]/manifest.yaml
Project: [project]
Skill: write-content
Scope: [LOCAL|NATIONAL|ECOMMERCE] (+ ecommerce addon: [yes|no])
Status: in_progress
Total units: [N]

Batching:
- parallel_max: 5
- total_batches: [M]

By type (only list types with count > 0):
- core-homepage: 1 pending
- core-about: 1 pending
- core-contact: 1 pending
- legal-page: [n] pending
- service-page: [n] pending           # Local
- location-page: [n] pending          # Local
- solution-page: [n] pending          # National
- industry-page: [n] pending          # National
- resource-page: [n] pending          # National
- case-study-page: [n] pending        # National
- core-pricing: [n] pending           # National
- product-page: [n] pending           # Ecommerce
- category-page: [n] pending          # Ecommerce
- buying-guide: [n] pending           # Ecommerce
- comparison-page: [n] pending        # Ecommerce
- commerce-functional: [n] pending    # Ecommerce
- custom-page: [n] pending            # All scopes

Directories created:
- [output_path]/core-pages/
- [output_path]/legal-pages/
- [output_path]/[scope-specific directories]/
```

## Output

- Manifest file at `[output_path]/manifest.yaml`
- Output directories created
- Confirmation for orchestrator

## Validation

- [ ] Manifest file created with top-level `blueprint:` key
- [ ] All unit specs have manifest entries
- [ ] No duplicate `unit_id` values
- [ ] All units start with `pending` status
- [ ] All units have `batch_id` and `batch_sequence` (from `_batch-assignments.candidate.yaml`)
- [ ] `batching` block has `parallel_max` and `total_batches`
- [ ] `_batch-assignments.candidate.yaml` passed `batch-lane.ts fit` (exit 0) and was published as `_batch-assignments.yaml`
- [ ] Output directories exist

## Notes

- Run once before parallel unit execution
- Manifest is source of truth for verification
- The orchestrator syncs unit statuses from disk after each round; batch workers never read or write the manifest
- Never manually edit manifest during execution
