---
name: run-content-quality
parent_skill: test-content-quality
inputs:
  required:
  - key: unit_specs_path
    type: path
    description: Path to unit specs directory.
  - key: manifest_path
    type: path
    description: Path to the write-content manifest.yaml used to resolve violating files to units for repairs.json.
  - key: proper_noun_evidence_path
    type: path
    description: Active workspace evidence path carrying proper-noun source records.
  optional: []
  variants: []
---

# Subroutine: validation/run-content-quality

## Purpose

Validate markdown writer deliverables after `content-writing-verify` and before design phases begin.

## Inputs

| Field | Required | Description |
|---|---|---|
| `deliverable_dir` | Yes | Directory containing writer markdown page deliverables. |
| `proper_noun_evidence_path` | Conditional | Directory or markdown file containing approved person, credential, alias, and affiliation records. Required only when authored content contains a qualifying proper-noun candidate. |
| `unit_specs_path` | Yes | Directory containing writer unit specs. Audience-language validation reads each matched spec's required `inputs.seo.title`, required `inputs.seo.description`, and optional `inputs.voice.vocabulary.use`; content-depth advisories use `target_word_count`; proper-noun scope uses matched `content_origin`. |
| `manifest_path` | Yes | Path to the write-content `manifest.yaml`. Its `output_dir` (defaulting to the manifest directory) is the unit-path base; each violating file resolves to a unit by matching `units[].path` for `repairs.json`. |
| `log_path` | Yes | Execution log path from handoff outputs. |
| `rules` | No | Optional rule-selection metadata for future narrowing; v1 runs the full deterministic rule set. |

## Procedure

1. Load and validate the handoff.
2. Discover `*.md` files recursively under the resolved content root.
3. Build the required unit-spec index before resolving proper-noun evidence.
4. Require `proper_noun_evidence_path` only when authored-scope content contains a qualifying person, credential, or affiliation candidate.
5. Run `.claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts` semantics once per file through the shared validator core.
6. Run proper-noun source matching against `proper_noun_evidence_path` for authored qualifying candidates, skipping matched `preserved` units.
7. Run blocking meta-description length checks against matched unit-spec `inputs.seo.description`; fail at more than 160 code points.
8. Run blocking `meta-jargon` checks against visible markdown body text and matched unit-spec SEO title/description, applying exact normalized `voice.vocabulary.use` exemptions.
9. Run content-depth advisory checks against markdown body text only.
10. Write `report.json` under `/.spec/workspaces/[workspace]/deliverables/testing/content-quality/[project]/` with file reports, skipped markers, violations, advisories, and aggregate status.
11. Write `report.md` under the same directory, grouped by file, with violations, advisories, skipped paragraphs, and evidence.
12. Write the execution log to `handoff.outputs.log_path`.
13. Write `repairs.json` into the report directory through the shared `gate-repairs` adapter (`mapFindings('content-quality-check', ...)`): `repairs: []` on PASS; on FAIL, one `violations` entry per violating file carrying `unit_id`, `path` relative to the manifest `output_dir`, `spec_path`, and `items` as `rule:line:excerpt` strings. `gate_handoff_id` is the handoff `id`; `blueprint` and `units_per_batch` (8) come from the manifest/envelope contract.
14. Return `DONE` and the log path only.

## Halt And Fail Behavior

- No violations: PASS, exit 0.
- Blocking violations: FAIL, exit 1, checkpoint remains the operator decision surface.
- Content-depth advisories: reported on PASS or FAIL runs but never placed in `violations[]`, never written to `repairs[]`, and never change the exit code.
- Invalid handoff, empty skip reason, unseeded blocking adapter, unreadable content root, missing `unit_specs_path`, missing `manifest_path`, missing matched unit spec coverage, or missing `proper_noun_evidence_path` when authored qualifying candidates exist: HALT, exit 2. HALT writes no `repairs.json`.
- A violating file that matches no `units[].path` in the manifest blocks the run: stderr names `UNMAPPABLE_FINDING:content-quality-check:<file>:<unit-unknown>`, exit 1, no `repairs.json`.
- Unreadable or non-parseable `unit_specs_path`, including malformed present `content_origin`, missing `inputs.seo.title` or `inputs.seo.description`, or malformed present `inputs.voice.vocabulary.use`: `INVALID_UNIT_SPECS`, HALT, exit 2.
- Invalid framework-owned meta-jargon constants, including the wrong schema marker, an empty term list, empty terms, or normalization-duplicate terms: `INVALID_CONSTANTS`, HALT, exit 2.

## Non-Goals

This subroutine does not rewrite content, suggest new prose, or accept bulk override inputs.
