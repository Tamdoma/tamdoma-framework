---
rule_id: hedging
category: cautious-language-density
severity: density-capped
binds_to_pass: 1
threshold:
  state: seeded
  per_thousand_words: 8
  per_paragraph: 2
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

state: seeded

Source block: parent-seed line 173 requires a density cap but does not provide the cap.

Issue [13] calibration:

- Clean fixture: `kit/fixtures/validation/anti-ai-smell/01-clean-both-reports/`; non-trip density recorded below threshold.
- Failure proxy fixture: `kit/fixtures/validation/anti-ai-smell/08-team-knowledge-cutoff/`; trip density recorded above threshold for model-uncertainty hedging when detector phrases are counted directly.
- Selected cap: `per_thousand_words: 8`, `per_paragraph: 2`.

## Failure mode

The report distances itself from its own findings, making the analysis sound generated or evasive.
