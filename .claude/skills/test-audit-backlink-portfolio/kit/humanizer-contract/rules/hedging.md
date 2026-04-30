---
rule_id: hedging
category: cautious-language-density
severity: density-capped
binds_to_pass: 1
threshold:
  state: requires-calibration
  per_thousand_words: TBD
  per_paragraph: TBD
exceptions: []
failure_output:
  blocks_phase: true
  emits_suggested_rewrite: false
  references_caveat: true
---

# Hedging Rule

## Rule statement

Cap pile-ups of cautious, distancing, or corporate hedging language.

## Why this rule exists

Audit prose can acknowledge uncertainty without burying the claim. `blader/humanizer` treats excessive hedging and filler disclaimers as a recurring AI pattern because they let a sentence sound careful while saying little.

## Detection list

Authority: parent-seed line 173 and `blader/humanizer` sections 23 and 24.

- `it is important to note that`
- `generally speaking`
- `to some extent`
- `from a broader perspective`
- `could potentially possibly`
- repeated corporate hedges that over-qualify a claim without adding evidence

## Threshold derivation

state: requires-calibration

Source block: parent-seed line 173 requires a density cap but does not provide the cap. Issue [13] must calibrate it.

## Failure mode

The report distances itself from its own findings, making the analysis sound generated or evasive.
