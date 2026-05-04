---
rule_id: em-dash
category: punctuation-density
severity: density-capped
binds_to_pass: 1
threshold:
  state: seeded
  per_thousand_words: 12
  per_paragraph: 2
exceptions:
  - compound-date-range
failure_output:
  blocks_phase: true
  emits_suggested_rewrite: false
  references_caveat: true
---

# Em Dash Rule

## Rule statement

Cap em dash density per 1,000 words and per paragraph. Do not ban em dashes outright.

## Why this rule exists

The parent seed treats em dash overuse as a density signal, not a binary sign of AI authorship. Plagiarism Today's 2025-06-26 test and The Ringer's 2025-08-20 article both reinforce the same boundary: em dashes can be a clue, but human writers also use them.

## Detection list

Authority: parent-seed lines 135 and 222.

- Count `—` characters used in prose.
- Exclude `compound-date-range`.
- Flag paragraphs where em dashes replace commas, parentheses, colons, or hyphens at a density above the calibrated cap.

## Threshold derivation

state: seeded

Source block: parent-seed line 135 establishes the density-cap requirement but does not specify numeric values.

Issue [13] calibration:

- Clean fixture: `kit/fixtures/validation/anti-ai-smell/01-clean-both-reports/`; non-trip density recorded below threshold.
- Failure fixtures: `kit/fixtures/validation/anti-ai-smell/02-team-em-dash-density/` and `kit/fixtures/validation/anti-ai-smell/03-client-em-dash-density/`; trip density recorded above threshold.
- Selected cap: `per_thousand_words: 12`, `per_paragraph: 2`.

## Failure mode

The rendered prose reads like it is using punctuation for artificial punch rather than analyst clarity.
