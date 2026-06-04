# Subroutine: validation/run-content-quality

## Purpose

Validate markdown writer deliverables after `content-writing-verify` and before design phases begin.

## Inputs

| Field | Required | Description |
|---|---|---|
| `deliverable_dir` | Yes | Directory containing writer markdown page deliverables. |
| `proper_noun_evidence_path` | Conditional | Directory or markdown file containing approved person, credential, alias, and affiliation records. Required only when authored content contains a qualifying proper-noun candidate. |
| `unit_specs_path` | No | Directory containing writer unit specs. Content-depth advisories use each matched spec's `target_word_count`; proper-noun scope uses matched `content_origin: authored` or `content_origin: preserved`. Omitted specs and absent legacy `content_origin` use fallback behavior. |
| `log_path` | Yes | Execution log path from handoff outputs. |
| `rules` | No | Optional rule-selection metadata for future narrowing; v1 runs the full deterministic rule set. |

## Procedure

1. Load and validate the handoff.
2. Discover `*.md` files recursively under the resolved content root.
3. Build the optional unit-spec index before resolving proper-noun evidence.
4. Require `proper_noun_evidence_path` only when authored-scope content contains a qualifying person, credential, or affiliation candidate.
5. Run `.claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts` semantics once per file through the shared validator core.
6. Run proper-noun source matching against `proper_noun_evidence_path` for authored qualifying candidates, skipping matched `preserved` units.
7. Run content-depth advisory checks against markdown body text only, using `unit_specs_path` when supplied.
8. Write `report.json` under `/.spec/workspaces/[workspace]/deliverables/testing/content-quality/[project]/` with file reports, skipped markers, violations, advisories, and aggregate status.
9. Write `report.md` under the same directory, grouped by file, with violations, advisories, skipped paragraphs, and evidence.
10. Write the execution log to `handoff.outputs.log_path`.
11. Return `DONE` and the log path only.

## Halt And Fail Behavior

- No violations: PASS, exit 0.
- Blocking violations: FAIL, exit 1, checkpoint remains the operator decision surface.
- Content-depth advisories: reported on PASS or FAIL runs but never placed in `violations[]` and never change the exit code.
- Invalid handoff, empty skip reason, unseeded blocking adapter, unreadable content root, or missing `proper_noun_evidence_path` when authored qualifying candidates exist: HALT, exit 2.
- Supplied unreadable or non-parseable `unit_specs_path`, including malformed present `content_origin`: HALT, exit 2.

## Non-Goals

This subroutine does not rewrite content, suggest new prose, or accept bulk override inputs.
