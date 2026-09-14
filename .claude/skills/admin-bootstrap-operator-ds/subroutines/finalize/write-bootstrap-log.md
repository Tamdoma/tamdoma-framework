---
name: write-bootstrap-log
parent_skill: admin-bootstrap-operator-ds
inputs:
  required:
  - key: log_path
    type: path
    description: Bootstrap log file path.
  optional:
  - key: force
    type: boolean
    description: Rebuild the shared operator design system after archiving the existing output.
---

# Subroutine: finalize/write-bootstrap-log

## Purpose

Append one audit-log phase entry after a real bootstrap write succeeds.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `bootstrap_metadata` | object | Completed bootstrap metadata. |
| `log_path` | path | `.claude/shared/design-systems/_operator-bootstrap-log.json`. |

## Procedure

1. Read the existing sibling audit log when present.
2. Append one `phase_log` entry with canonical persona seed, upstream skill version, palette strategy, typography strategy, force metadata, handoff path, and halt reason.
3. Write the log atomically.
4. Do not append on default no-op.

## Outputs

| Output | Location | Description |
|---|---|---|
| bootstrap log | `.claude/shared/design-systems/_operator-bootstrap-log.json` | Append-only audit log. |

## Verification

- [ ] Default no-op appends no log entry.
- [ ] Log is a sibling of `_operator/`, not inside it.
- [ ] Log follows the `phase_log` schema.
- [ ] `_typography_strategy` is `"upstream-coordinated"`.

## HALT Conditions

- `BOOTSTRAP_OUTPUT_INVALID` - Existing or next audit log shape is invalid.
