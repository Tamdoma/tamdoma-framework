# Subroutine: validation/run-content-quality

## Purpose

Validate markdown writer deliverables after `content-writing-verify` and before design phases begin.

## Inputs

| Field | Required | Description |
|---|---|---|
| `deliverable_dir` | Yes | Directory containing writer markdown page deliverables. |
| `log_path` | Yes | Execution log path from handoff outputs. |
| `rules` | No | Optional rule-selection metadata for future narrowing; v1 runs the full deterministic rule set. |

## Procedure

1. Load and validate the handoff.
2. Discover `*.md` files recursively under the resolved content root.
3. Run `.claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts` semantics once per file through the shared validator core.
4. Write `report.json` under `/.spec/workspaces/[workspace]/deliverables/testing/content-quality/[project]/` with file reports, skipped markers, violations, and aggregate status.
5. Write `report.md` under the same directory, grouped by file, with line number, rule id, paragraph excerpt, and evidence.
6. Write the execution log to `handoff.outputs.log_path`.
7. Return `DONE` and the log path only.

## Halt And Fail Behavior

- No violations: PASS, exit 0.
- Blocking violations: FAIL, exit 1, checkpoint remains the operator decision surface.
- Invalid handoff, empty skip reason, unseeded blocking adapter, or unreadable content root: HALT, exit 2.

## Non-Goals

This subroutine does not rewrite content, suggest new prose, or accept bulk override inputs.
