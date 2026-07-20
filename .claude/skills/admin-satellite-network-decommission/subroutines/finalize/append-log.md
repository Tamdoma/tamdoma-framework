# Subroutine: finalize/append-log

## Purpose

Append one structured JSONL event for each tear-down stage transition.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `archive_path` | path | Archive folder. |
| `event` | object | Structured transition event. |

## Procedure

1. Validate event schema version.
2. Validate network id.
3. Validate stage.
4. Validate status.
5. Validate timestamp.
6. Ensure context is an object.
7. Serialize as one JSON object.
8. Append exactly one newline.
9. Write to `tear-down.log.jsonl`.
10. Keep dynamic data in structured fields.
11. Do not interpolate dynamic values into prose-only logs.
12. Halt when required fields are missing.

## Outputs

| Output | Location | Description |
|---|---|---|
| log_entry | `tear-down.log.jsonl` | One audit row. |

## Verification

- [ ] The appended row parses as JSON.
- [ ] The row matches the log schema.
- [ ] No snapshot file is edited.

