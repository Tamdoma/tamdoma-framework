# Subroutine: analytics/summarize-stage

## Purpose

Emit one concise transition summary after a ledger state change so the operator can see progress without opening the archive.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `network_id` | string | Network being retired. |
| `stage` | string | Stage that just transitioned. |
| `status` | string | New ledger state. |
| `report_path` | path | Structured report path. |

## Procedure

1. Read the current stage result from the report payload.
2. Confirm the stage has exactly one final state.
3. Confirm the report path points outside `snapshot/`.
4. Build a single line with structured fields.
5. Include network id, stage, status, and report path.
6. Do not include dynamic secrets or Cloudflare tokens.
7. Do not emit a multi-line narrative.
8. Preserve machine-readability for log capture.
9. Return the line to stdout.
10. If any required input is absent, halt with `MISSING_INPUT`.

## Outputs

| Output | Location | Description |
|---|---|---|
| summary | stdout | One transition summary. |

## Verification

- [ ] Exactly one stdout line is emitted.
- [ ] The line names the report path.
- [ ] No secret-like values are printed.

