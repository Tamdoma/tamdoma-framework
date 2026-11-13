# Two Pass Audit Contract

## Pass ordering

The reviewer reads the rendered report after report rendering and before operator approval.

There is no blocking pass. Pass 2 asks the rendered report: "What makes this still feel AI generated?" The answer is recorded as an advisory note and may cite any rule in `humanizer-contract/INDEX.md`.

## Expected artifacts

The reviewer records pass 2 advisory notes with `rule_id`, `severity`, `source_location`, `reason`, and `suggested_rewrite` when available.

## Note semantics

`advisory` findings never block phase completion. They are surfaced as pass-2 notes and may emit suggested rewrites. A note that cites a density pattern includes the cumulative-signals caveat.

Pass 2 is judgment, but it binds each note to a rule id and a source location.

## Boundary

This file defines the runtime contract. It does not implement the review, define threshold numbers, generate fixtures, or prescribe internal code structure for [13].
