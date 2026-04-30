---
rule_id: em-dash
category: punctuation-density
severity: density-capped
binds_to_pass: 1
threshold:
  state: requires-calibration
  per_thousand_words: TBD
  per_paragraph: TBD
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

state: requires-calibration

Source block: parent-seed line 135 establishes the density-cap requirement but does not specify numeric values. Issue [13] must calibrate `per_thousand_words` and `per_paragraph`.

## Failure mode

The rendered prose reads like it is using punctuation for artificial punch rather than analyst clarity.
