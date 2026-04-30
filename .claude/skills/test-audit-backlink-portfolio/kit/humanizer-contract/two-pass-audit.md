# Two Pass Audit Contract

## Pass ordering

The validator runs the humanizer contract after report rendering and before phase completion.

Pass 1 applies every `hard-fail` and `density-capped` rule from `humanizer-contract/INDEX.md`.

Pass 2 asks the rendered report: "What makes this still feel AI generated?" The answer is recorded as structured evidence and may cite advisory rules.

## Expected artifacts

The validator records:

- pass 1 rule findings with `rule_id`, `severity`, `binds_to_pass`, `threshold.state`, `matched_text`, `source_location`, and `verdict`;
- pass 2 advisory notes with `rule_id`, `severity`, `source_location`, `reason`, and `suggested_rewrite` when available;
- a final verdict with `passed`, `blocking_findings`, and `advisory_findings`.

## Failure semantics

`hard-fail` findings block pass 1 on any match.

`density-capped` findings block pass 1 only when the calibrated threshold is exceeded. The finding must include the cumulative-signals caveat.

`advisory` findings never block phase completion. They are surfaced as pass-2 evidence and may emit suggested rewrites.

## Deterministic verdict shape

The same rendered report and the same calibrated threshold set must produce the same pass-1 verdict. Pass 2 may include judgment, but it must still bind each note to a rule id and a source location.

## Boundary

This file defines the runtime contract. It does not implement the validator, define threshold numbers, generate fixtures, or prescribe internal code structure for [13].
