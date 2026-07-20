# Subroutine: finalize/write-report

## Purpose

Write the mutable markdown and JSON tear-down reports as siblings of the immutable snapshot.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `archive_path` | path | Archive folder. |
| `report` | object | Structured report payload. |

## Procedure

1. Validate report schema version.
2. Validate top-level snake_case fields.
3. Validate stage and status.
4. Validate expected ranking impact value and source.
5. Validate every site row.
6. Validate every domain retirement row.
7. Validate every CF Pages operation row.
8. Validate manual follow-up and operator acceptance blocks.
9. Write `tear-down-report.json`.
10. Render a concise `tear-down-report.md`.
11. Keep both files outside `snapshot/`.
12. Halt on schema mismatch.

## Outputs

| Output | Location | Description |
|---|---|---|
| report_json | archive sibling | Structured report. |
| report_md | archive sibling | Operator-readable report. |

## Verification

- [ ] JSON report validates against kit schema.
- [ ] Markdown report names all statuses.
- [ ] Snapshot remains unchanged.

