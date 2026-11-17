---
name: finalize/wireframe-merge
parent_skill: arch-create-wireframe
version: "2.0.0"
description: |
  Closes finalize after the traceability gate passes: writes _wireframe-notes.md once in single-writer context
  with the validated omission waivers, then the execution log.
inputs:
  required:
    - key: output_path
      type: path
      description: "Wireframes dir <deliverables>/architecture/wireframes/<project>/"
outputs_written:
  - path: "[output_path]/_wireframe-notes.md"
    description: "Final _wireframe-notes.md with stems, evidence summary and omission waivers"
outputs:
  - key: wireframe_notes
    type: path
    description: "Final _wireframe-notes.md with stems, evidence summary and omission waivers"
  - key: log
    type: path
    description: "Execution log at handoff.outputs.log_path"
---

# Wireframe Merge (Finalize)

## Purpose

Writes `_wireframe-notes.md` once, after `finalize/section-traceability` passed. Batch workers never write it. This subroutine adds and changes no section, brief or stem list.

## Process

### Step 1: Read The Validated Sidecars

Read every `output_path/_section-source-map/<stem>.yaml` and collect its `omission_waivers`. Use each sidecar's `template_type` as the waiver scope label and its `stem` for file paths.

### Step 2: Write `_wireframe-notes.md`

Write `output_path/_wireframe-notes.md`:

```markdown
# Wireframe Notes

## Stems

- [stem] ([template_type], base [base_stem]): [routes count] routes, evidence [read | facts-only | default]

## Evidence

- Units: [n] reads carded
- Read notes: [route]: [read] usable_page1 [n]
- Facts-only pages: [route]: [reason]
- Locks not offered: [route]: [key]
- Borrowed bans: [route]: [topic] [n]/[m]: [rationale]
- Punished bans: [route]: [topic]: [rationale]

## Custom Patterns

- [stem] > [section-id]: [why no library id fits]

## Omission Waivers

- [template_type] > [section_id]: [source_tier] [source_name]: [reason]
```

Take the evidence lines from the `plan-units.ts` and `assemble-wireframes.ts` output recorded in the log, and each borrowed-ban and punished-ban rationale from its sidecar.

### Step 3: Return

```
DONE
Log: [handoff.outputs.log_path]
```

## Validation Checklist

- [ ] `finalize/section-traceability` recorded PASS before this step
- [ ] `_wireframe-notes.md` written once (single writer)
- [ ] Every sidecar waiver rendered under Omission Waivers
