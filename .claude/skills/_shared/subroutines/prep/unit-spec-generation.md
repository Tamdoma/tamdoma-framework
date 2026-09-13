---
name: prep/unit-spec-generation
parent_skill: _shared
type: shared
version: "1.0.0"
description: |
  Generates deterministic YAML unit specs from input data.
  Used by unit-execution skills to create work queue for parallel execution.
inputs:
  required:
    - key: input_path
      type: path
      description: "Path to source data (IA deliverable, requirements doc, or spec file)"
    - key: output_path
      type: path
      description: "Base path for unit spec files"
  optional:
    - key: unit_type_map
      type: path
      description: "Path to mapping rules file for categorizing units by type"
    - key: shared_context
      type: path
      description: "Path to common fields file to include in all unit specs"
outputs:
  - key: unit_spec_files
    type: path
    description: "Unit spec files at [output_path]/[unit_id].yaml"
---

# Unit Spec Generation

## Purpose

Transforms input data (IA, business info, requirements) into deterministic YAML unit spec files that drive individual unit execution. This enables parallel processing by pre-computing all unit requirements.

## When to Use

- During prep phase of unit-execution skills
- Before spawning parallel unit writer Tasks
- When converting IA or requirements into actionable work items

## Input

**Required:**
- `input_path`: Path to source data (IA deliverable, requirements doc, or spec file)
- `output_path`: Base path for unit spec files (typically `/.spec/[workspace]/context/[project]/unit-specs/`)

**Optional:**
- `unit_type_map`: Mapping rules for categorizing units by type
- `shared_context`: Common fields to include in all unit specs

## Process

### Step 1: Parse Input Source

Read and parse the input source:

1. If IA deliverable: Extract page inventory from structure
2. If requirements object: Parse each requirement entry
3. If spec file: Load YAML/JSON directly

**Extract for each unit:**
- Identifier (slug, ID, or name)
- Unit type (service-page, location-page, core, etc.)
- Title
- Route (if applicable)
- Requirements or specifications

### Step 2: Normalize Unit Data

For each extracted unit:

1. Generate path-safe `unit_id` from identifier
2. Determine `unit_type` using type map or inference
3. Calculate `output_relpath` based on unit type
4. Extract unit-specific inputs (keep small)

### Step 3: Write Unit Spec Files

For each unit, write YAML spec to `[output_path]/[unit_id].yaml`:

```yaml
unit_id: "[path-safe-slug]"
unit_type: "[type-discriminator]"
output_relpath: "[type]-pages/[slug].md"
route: "/[route-path]/"          # null if not applicable
title: "[Unit Title]"

inputs:                           # Keep small (prefer paths)
  primary_keyword: "[value]"
  target_location: "[value]"
  # ... unit-specific fields

source:
  path: "[input_path]"
  section: "[section-reference]"  # Where in source this came from
  notes: null

status: pending
```

### Step 4: Generate Summary

Return summary for orchestrator:

```
UNIT SPECS GENERATED
====================
Total: [N] units
Path: [output_path]

By type:
- service-page: [n]
- location-page: [n]
- core: [n]
- legal: [n]

Files:
- [unit_id].yaml
- [unit_id].yaml
- ...
```

## Output

- Unit spec files at `[output_path]/[unit_id].yaml`
- Summary of generated specs for orchestrator logging

## Canonical Unit Spec Schema

```yaml
unit_id: "string"            # path-safe identifier (slug, component name, route id)
unit_type: "string"          # skill-scoped discriminator (service-page, location-page, etc.)
output_relpath: "string"     # path relative to output_path
route: "string|null"         # route path (only for route/page-like units)
title: "string|null"         # human-readable title

inputs: {}                   # unit-specific inputs (keep small, prefer paths)

source:
  path: "string|null"        # upstream artifact path
  section: "string|null"     # section reference within source
  notes: "string|null"       # extraction notes

status: pending              # always starts as pending
```

## Validation

- [ ] All units have unique `unit_id` values
- [ ] All units have valid `unit_type` discriminator
- [ ] All `output_relpath` values are valid paths
- [ ] No duplicate routes
- [ ] Source attribution included for traceability

## Notes

- Unit specs are deterministic: same input = same specs
- Keep `inputs` object small; use paths to reference larger data
- Status always starts as `pending` (manifest-init updates to track progress)
- This subroutine does NOT write content, only specs
