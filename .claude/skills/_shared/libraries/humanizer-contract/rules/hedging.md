---
rule_id: hedging
category: cautious-language-density
severity: advisory
binds_to_pass: 2
threshold:
  state: seeded
  per_thousand_words: 8
  per_paragraph: 2
exceptions: []
failure_output:
  blocks_phase: false
  emits_suggested_rewrite: false
  references_caveat: true
---

# Hedging Rule

## Rule statement

Flag pile-ups of cautious, distancing, or corporate hedging language.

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

state: seeded

Source block: parent-seed line 173 requires a density cap but does not provide the cap.

Issue [13] calibration:

- Clean fixture: `kit/fixtures/validation/anti-ai-smell/01-clean-both-reports/`; non-trip density recorded below threshold.
- Advisory density guide: `per_thousand_words: 8`, `per_paragraph: 2`.

## Failure mode

The report distances itself from its own findings, making the analysis sound generated or evasive.
