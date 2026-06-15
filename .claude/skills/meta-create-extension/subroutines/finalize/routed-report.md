# Subroutine: finalize/routed-report

## Purpose

Emit a structured owner-routed report for blocking extension sufficiency gaps and stop before writing any registry files.

## When to Use

Run when `validation/sufficiency-analysis` returns `status: blocked`.

## Input

| Field | Type | Required | Description |
|---|---|---|---|
| `sufficiency_result` | object | Yes | Blocked sufficiency result with gap rows. |

## Process

### Step 1: Preserve Gap Rows

For every blocking gap, emit one row with these fields:

| Field | Description |
|---|---|
| `gap_kind` | `missing_phase_skill`, `missing_phase_subroutine`, or `missing_consumer_subroutine`. |
| `extension_field` | Manifest field path such as `phases[0].skill`. |
| `phase_or_target` | Inserted phase name or contribution target phase. |
| `referenced_skill` | Skill named by the extension or resolved target phase. |
| `referenced_subroutine` | Selected target id when applicable. |
| `resolved_path` | Expected on-disk path when applicable. |
| `owner_skill_to_run` | `meta-create-skill` or `meta-update-skill-subroutines`. |
| `reason` | Why the definition cannot be written. |
| `suggested_next_input` | Fill-ready input for the owner skill. |

### Step 2: Build Owner Handoff Guidance

For `missing_phase_skill`, route to `meta-create-skill` with the needed skill name and phase purpose. Never scaffold a placeholder skill.

For `missing_phase_subroutine` or `missing_consumer_subroutine`, route to `meta-update-skill-subroutines` with an advisory spec skeleton shaped by `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md`.

The spec skeleton is advisory input only. It must not pre-apply a consumer skill edit or bypass the target skill's Phase Contracts impact gate.

### Step 3: Halt

Return:

```text
HALT: EXTENSION_SUFFICIENCY_GAP
```

Do not run `finalize/write-definition` after this halt.

## Output

Returns a structured report and no filesystem writes under `.claude/extensions/`.

## Validation

- [ ] Every gap row names exactly one owner skill.
- [ ] Missing phase skills route to `meta-create-skill`.
- [ ] Missing subroutines route to `meta-update-skill-subroutines`.
- [ ] No skill folder is created.
- [ ] No consumer skill or blueprint is edited.
- [ ] No extension registry file is written.
