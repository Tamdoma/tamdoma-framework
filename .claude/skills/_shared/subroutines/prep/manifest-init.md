---
name: prep/manifest-init
parent_skill: _shared
type: shared
version: "1.0.0"
description: |
  Initializes manifest.yaml for tracking unit completion.
  Creates inventory of all units with pending status.
inputs:
  required:
    - key: unit_specs_path
      type: path
      description: "Path to unit spec files from unit-spec-generation"
    - key: output_path
      type: path
      description: "Where to write manifest.yaml and deliverables"
outputs:
  - key: manifest_path
    type: path
    description: "Written manifest file at [output_path]/manifest.yaml"
---

# Manifest Initialization

## Purpose

Creates the `manifest.yaml` file that tracks unit completion status for unit-execution skills. This enables verification, progress tracking, and QA validation.

## When to Use

- After `prep/unit-spec-generation` has created unit specs
- Before spawning parallel unit writer Tasks
- At the start of any multi-unit skill execution

## Input

**Required:**
- `unit_specs_path`: Path to unit spec files (from unit-spec-generation)
- `output_path`: Where to write manifest and deliverables

**From Skill Context:**
- `project`: Project identifier
- `skill`: Skill name (e.g., `write-content`)

## Process

### Step 1: Collect Unit Inventory

Read all unit spec files from `unit_specs_path`:

1. Glob for `*.yaml` files
2. Parse each spec file
3. Extract: `unit_id`, `unit_type`, `output_relpath`, `route`

### Step 2: Build Manifest Structure

Create manifest object:

```yaml
project: "[project-name]"
created: "[YYYY-MM-DD]"
skill: "[prefix]-[skill-name]"
status: in_progress
total_units: [N]

units:
  - unit_id: "[slug]"
    unit_type: "[type]"
    path: "[output_relpath]"
    route: "[route]"          # null if not applicable
    status: pending
  # ... all units
```

### Step 3: Write Manifest

Write to `[output_path]/manifest.yaml`

### Step 4: Confirm Creation

Return confirmation:

```
MANIFEST INITIALIZED
====================
Path: [output_path]/manifest.yaml
Project: [project-name]
Skill: [skill-name]
Status: in_progress
Total units: [N]

Unit breakdown:
- pending: [N]
- in_progress: 0
- complete: 0
- failed: 0
```

## Output

- Manifest file at `[output_path]/manifest.yaml`
- Confirmation for orchestrator logging

## Canonical Manifest Schema

```yaml
project: "string"
created: "YYYY-MM-DD"
skill: "[prefix]-[skill-name]"
status: in_progress | complete
total_units: 0

units:
  - unit_id: "string"
    unit_type: "string"
    path: "string"           # output_relpath from unit spec
    route: "string|null"     # route path if applicable
    status: pending | in_progress | complete | failed
```

## Status Transitions

| Current | Valid Next | Trigger |
|---------|------------|---------|
| `pending` | `in_progress` | Unit writer Agent starts |
| `in_progress` | `complete` | Unit writer Agent succeeds |
| `in_progress` | `failed` | Unit writer Agent fails |
| `failed` | `in_progress` | Retry attempt |

**Manifest `status`:**
- `in_progress`: Any unit is pending or in_progress
- `complete`: All units are complete (none pending/failed)

## Validation

- [ ] Manifest file created at correct path
- [ ] All unit specs have corresponding manifest entries
- [ ] No duplicate `unit_id` values
- [ ] All units start with `pending` status
- [ ] Manifest `status` is `in_progress`

## Notes

- Manifest is the source of truth for verification
- Unit writers update manifest after completing each unit
- QA validates manifest entries against actual files
- Never manually edit manifest during execution
