---
name: finalize/wireframe-merge
parent_skill: arch-create-wireframe
version: "1.0.0"
description: |
  Merges per-template wireframe outputs into final deliverables.
  Writes _wireframe-notes.md once in single-writer context.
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
outputs_written:
  - path: "[output_path]/_wireframe-notes.md"
    description: "Final _wireframe-notes.md with research evidence, pattern decisions, and deviations"
outputs:
  - key: wireframe_notes
    type: path
    description: "Final _wireframe-notes.md with research evidence, pattern decisions, and deviations"
  - key: log
    type: path
    description: "Execution log at handoff.outputs.log_path"
---

# Wireframe Merge (Finalize)

## Purpose

Aggregates per-template wireframe outputs from batch agents into the final wireframe deliverables. Writes `_wireframe-notes.md` once in a single-writer context — this shared artifact cannot be safely written by parallel batch agents. Runs after `finalize/section-traceability` in the SKILL.md whole-skill route; this subroutine assumes the cross-reference gate has already passed.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `manifest_path` | path | Yes | Status tracking manifest |
| `output_path` | path | Yes | Wireframe deliverables directory |
| `section_research_path` | path | Yes | Path to `_section-research.yaml` |

## Process

### Step 1: Verify Batch Completion

1. Read manifest — verify no template types are `pending` or `in_progress`
2. Count completed vs failed
3. If any still pending: `HALT: BATCH_INCOMPLETE`

### Step 2: Cross-Template Consistency Check

1. Read all per-template wireframe outputs
2. Verify section naming conventions are consistent across templates
3. Check for duplicate section names that might confuse downstream consumers
4. Verify CTA placement follows a consistent pattern across page types

### Step 3: Write `_wireframe-notes.md`

Read each completed manifest row's validated `_section-source-map/<wireframe_stem>.yaml` and collect its `omission_waivers` before writing the notes file. Use manifest `template_type` values for waiver scope labels and `wireframe_stem` values for file paths.

Write to `output_path/_wireframe-notes.md` with:

1. **Research Evidence** — What intelligence informed section decisions (from `_section-research.yaml`)
2. **Pattern Decisions** — Which patterns from the library were used and why
3. **Deviations** — Sections that deviate from standard patterns, with rationale
4. **Custom Patterns** — Sections created without a library match
5. **Omission Waivers** — Validated `omission_waivers` read from each manifest row's `_section-source-map/<wireframe_stem>.yaml`

This file is written once by the finalize agent — not by batch agents.

### Step 4: Return

```
DONE
Log: [handoff.outputs.log_path]
```

## Validation Checklist

- [ ] All template types verified complete before merging
- [ ] Cross-template section naming consistent
- [ ] `_wireframe-notes.md` written once (single-writer)
- [ ] Research evidence documented
- [ ] Pattern decisions documented
- [ ] Validated omission waivers rendered into `_wireframe-notes.md`
