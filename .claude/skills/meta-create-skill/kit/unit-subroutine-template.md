---
name: units/[unit-type]
parent_skill: [prefix]-[skill-name]
version: "1.0.0"
description: |
  Writes [unit-type] units. Accepts unit spec path, produces single output file.
---

# [Unit Type] Writer

## Purpose

Writes a single [unit-type] unit based on a pre-generated unit spec. Produces one output file per execution.

---

## Spec-First Execution Contract

### Allowed Reads

| File | Purpose |
|------|---------|
| Unit spec YAML | All unit-specific data |
| Run manifest | Status tracking |
| Existing artifact | Rewrites only |
| Brand voice / fixtures | If explicitly allowed in skill contracts |

### Forbidden Reads

| File | If You Need This Data... |
|------|--------------------------|
| Upstream planning docs (IA, PRD) | It should be in unit spec `inputs.*` |
| Global mapping tables | Extract target row into spec during prep |
| Large shared files | Prep should have extracted relevant data |
| Other unit specs | Cross-unit work belongs in Finalize |

### Failure Mode

If required data is missing from unit spec:
1. **Do not** read shared files to find it
2. **DO** update manifest: `status: failed`, `reason: "Missing [field]"`
3. **DO** exit immediately (fail fast)

This surfaces the problem to prep phase where it belongs.

## When to Use

- Orchestrator dispatches through the batch skill's `work.items` with `unit_type: [unit-type]`
- Unit spec exists at provided `unit_spec_path`
- Part of parallel execution wave for [skill-name]

## Input

**Required (from spawn):**
- `unit_spec_path`: Path to unit spec YAML file
- `output_path`: Base path for output files
- `manifest_path`: Path to manifest.yaml for status updates

**From Unit Spec (loaded automatically):**
- `unit_id`: Slug/identifier for this unit
- `unit_type`: Type discriminator (should match this subroutine)
- `output_relpath`: Relative path for output file
- `title`: Unit title
- `inputs`: Unit-specific input data

**From Kit Context (pre-loaded):**
- Quickref principles
- Validation rules
- Template structure

## Process

### Step 1: Load Unit Spec

Read unit spec from `unit_spec_path`:
```yaml
unit_id: "[slug]"
unit_type: "[unit-type]"
output_relpath: "[type]/[slug].md"
title: "[Title]"
inputs:
  [unit-specific fields]
source:
  path: "[upstream-path]"
```

Verify `unit_type` matches this subroutine.

### Step 2: Update Manifest (In Progress)

Update manifest.yaml:
- Set unit status to `in_progress`

### Step 3: Apply Kit Principles

Load and apply from `kit/quickref.md`:
- Core principles from quickref summary
- Validation shortcuts for this unit type
- Template structure

### Step 4: [Unit-Type-Specific Processing]

[Specific steps for this unit type]

1. [Step 1]
2. [Step 2]
3. [Step 3]

### Step 5: Validate Output

Run validation shortcuts:
- [ ] [Quick check 1]
- [ ] [Quick check 2]
- [ ] [Unit-specific check 1]
- [ ] [Unit-specific check 2]

### Step 6: Write Output

Write to `[output_path]/[output_relpath]`:

```markdown
---
created: [YYYY-MM-DD]
skill: [prefix]-[skill-name]
unit_type: [unit-type]
unit_id: [unit_id]
status: draft
---

# [Title]

[Content following kit/templates structure]

<!-- METADATA -->
<!-- Everything below is producer-internal metadata per the deliverable metadata boundary convention -->

## Handoff Notes

- Completed: [what was done]
- Decisions: [choices made]
- Open: [any issues]
```

### Step 7: Update Manifest (Complete)

Update manifest.yaml:
- Set unit status to `complete`
- If error occurred, set status to `failed`

### Step 8: Return Status

Return execution summary:
```
UNIT COMPLETE
=============
Unit: [unit_id]
Type: [unit-type]
Path: [output_path]/[output_relpath]
Status: complete
```

## Output

- Unit file at `[output_path]/[output_relpath]`
- Updated manifest.yaml entry

## Validation

- [ ] Unit spec loaded and verified
- [ ] Unit type matches this subroutine
- [ ] Kit principles applied (evidence in output)
- [ ] Output file created at correct path
- [ ] Manifest updated with correct status
- [ ] No placeholder text in output

## Notes

- This subroutine produces exactly ONE unit
- For batch execution, orchestrator spawns multiple Tasks
- If unit spec is invalid, update manifest to `failed` and return error
- Always update manifest before returning (even on failure)
- Artifact-producing parent skills also include `targeted/apply-change` as a sibling wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`; unit subroutines remain unit-only and do not dispatch to that wrapper.
