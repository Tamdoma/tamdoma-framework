---
name: finalize/section-traceability
parent_skill: arch-create-wireframe
version: "1.0.0"
description: |
  Cross-reference gate verifying every emitted wireframe section traces to
  research or IA extraction before final notes are written.
inputs:
  required:
    - key: manifest_path
      type: path
      description: "Status tracking manifest"
    - key: output_path
      type: path
      description: "Wireframe deliverables directory"
    - key: section_research_path
      type: path
      description: "Path to _section-research.yaml"
    - key: ia_sections_path
      type: path
      description: "Path to normalized IA extraction sections with section_key values"
outputs:
  - key: traceability_status
    type: string
    description: "PASS when all emitted section IDs are source-backed"
  - key: log
    type: path
    description: "Execution log at handoff.outputs.log_path"
---

# Section Traceability (Finalize)

## Purpose

Verifies every public wireframe section ID against template-local source sidecars and upstream research or IA extraction artifacts. This subroutine is a leaf executor: it reads artifacts, HALTs on cross-reference failure, and does not dispatch sibling subroutines.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `manifest_path` | path | Yes | Status tracking manifest |
| `output_path` | path | Yes | Wireframe deliverables directory |
| `section_research_path` | path | Yes | Path to `_section-research.yaml` |
| `ia_sections_path` | path | Yes | Path to normalized IA extraction sections with `section_key` values |

## Process

### Step 1: Resolve Completed Templates

Read `manifest_path` and enumerate template entries with `status: complete`. Each completed entry carries:

```yaml
template_type: SERVICE-LOCATION
wireframe_stem: service-location
status: complete
```

Use `template_type` for `_section-research.yaml` and IA extraction lookups. Use `wireframe_stem` for public markdown and sidecar paths. For each completed template, confirm `output_path/_section-source-map/<wireframe_stem>.yaml` exists.

If a completed template is missing its sidecar: `HALT: SOURCE_MAP_MISSING`.

### Step 2: Validate Public Markdown And Sidecar IDs Match

For each completed template, parse public section IDs from `output_path/wireframes/<wireframe_stem>.md` `## Sections`.

For every public section ID, confirm the sidecar has a matching `sections[].id` record.

For every sidecar `sections[].id`, confirm the public markdown has a matching section ID. This reverse check is a finalize backstop for batch-side source-map drift.

If a public section ID has no matching sidecar record, or a sidecar record has no matching public section ID: `HALT: UNBACKED_SECTION`.

### Step 3: Validate Source Tier Enum

For every sidecar record, validate `source_tier` is one of:

- `consensus`
- `ia_gap`
- `opportunity`
- `ia_extraction`

If a sidecar record uses any other value: `HALT: INVALID_SOURCE_TIER`.

### Step 4: Validate Source Name Resolution

For every sidecar record, resolve `source_name` against the tier-appropriate upstream collection:

| `source_tier` | Upstream collection |
|---------------|---------------------|
| `consensus` | `_section-research.yaml` `templates.<template_type>.consensus_sections[].section_key` |
| `ia_gap` | `_section-research.yaml` `templates.<template_type>.ia_gaps[].section_key` |
| `opportunity` | `_section-research.yaml` `templates.<template_type>.opportunity_sections[].section_key` |
| `ia_extraction` | `ia_sections_path` `templates.<template_type>.sections[].section_key` |

If `source_name` does not resolve: `HALT: UNBACKED_SECTION`.

### Step 5: Validate Consensus Omissions

For each consensus section in `_section-research.yaml` that is not represented by a public section's sidecar record with `source_tier: consensus` and matching `source_name`, scan the same template sidecar's embedded `omission_waivers` collection for:

```yaml
section_id: [omitted public section id]
source_tier: consensus
source_name: [consensus section_key]
reason: [specific rationale]
template: [template_type]
```

The waiver match uses `{ template, source_tier: consensus, source_name }` plus a non-empty `section_id` and `reason`. `section_id` records the omitted public section ID and does not need to equal `source_name`.

If a missing consensus section lacks a matching omission waiver: `HALT: UNADDRESSED_CONSENSUS_SECTION`.

## Validation Checklist

- [ ] Every completed manifest row carries `template_type` and `wireframe_stem`
- [ ] Every completed manifest template has a template-local sidecar
- [ ] Every public section ID has a matching sidecar record
- [ ] Every sidecar section ID has a matching public section ID
- [ ] Every sidecar record uses a closed `source_tier` value
- [ ] Every `source_name` resolves to the tier-appropriate upstream `section_key`
- [ ] Every consensus section is represented by a public section's consensus source record or has a same-template omission waiver
- [ ] Cross-reference logic reads on-disk artifacts only; no live re-extraction
- [ ] No sibling subroutine is dispatched from this subroutine
