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
      description: "Path to normalized IA extraction sections at context/architecture/[project]/unit-specs/ia-sections.yaml with section_key values"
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
| `ia_sections_path` | path | Yes | Path to normalized IA extraction sections at `context/architecture/[project]/unit-specs/ia-sections.yaml` with `section_key` values |

## Process

### Step 1: Run The Traceability Gate

Invoke the gate script:

```text
bun .claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts --manifest <manifest_path> --output <output_path> --research <section_research_path> --ia <ia_sections_path>
```

The script checks every completed `units[]` manifest row: sidecar existence, public markdown ↔ sidecar section ID parity in both directions, the closed `source_tier` enum, `source_name` resolution against the tier-appropriate upstream `section_key`, and consensus omission waivers.

### Step 2: Handle The Verdict

- Exit 0 (`[PASS]`): record `traceability_status: PASS` and continue.
- Non-zero exit: `HALT` with the codes the script printed (`SOURCE_MAP_MISSING`, `UNBACKED_SECTION`, `INVALID_SOURCE_TIER`, `UNADDRESSED_CONSENSUS_SECTION`, or a usage/IO error on exit 2). Record the printed codes in the log.

## Validation Checklist

- [ ] Gate script invoked with `--manifest`, `--output`, `--research`, and `--ia`
- [ ] Script exited 0 (`[PASS]`)
- [ ] On non-zero exit, the script's printed codes were recorded in the log and surfaced in the HALT
- [ ] No sibling subroutine is dispatched from this subroutine
