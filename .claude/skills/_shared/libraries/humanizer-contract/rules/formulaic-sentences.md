---
rule_id: formulaic-sentences
category: sentence-structure-density
severity: advisory
binds_to_pass: 2
threshold:
  state: seeded
  per_thousand_words: 10
  per_paragraph: 2
exceptions: []
failure_output:
  blocks_phase: false
  emits_suggested_rewrite: false
  references_caveat: true
---

# Formulaic Sentences Rule

## Rule statement

Flag repeated formulaic sentence structures that make prose sound templated rather than reasoned.

## Why this rule exists

The parent seed lists structures that repeatedly appear in AI-shaped prose. `blader/humanizer` separately names copula avoidance, negative parallelisms, rule-of-three overuse, elegant variation, false ranges, and fragmented headers.

## Detection list

Authority: parent-seed lines 154-161 and `blader/humanizer` sections 8-12 and 29.

- Copula avoidance: `serves as`, `stands as`, `marks the`, `represents`, `functions as`, `embodies`.
- Negative parallelisms: `not only X, but also Y`, `not X, but Y`, `not just X, it's Y`, `no X, no Y, just Z`.
- Superficial trailing `-ing` phrases bolted on for fake depth, including phrases like `highlighting their significance`, `reflecting its continued relevance`, and `contributing to the broader landscape`.
- `Despite X, faces challenges` and `Despite challenges, continues to thrive` templates.
- Forced rule-of-three rhythm when three items are not content-driven.
- Elegant variation that cycles synonyms for one entity instead of reusing the stable term.
- False ranges using `from X to Y` when X and Y are not a meaningful scale.
- Fragmented headers where a heading is followed by a one-line restatement before the real content begins.

## Threshold derivation

state: seeded

Source block: parent-seed lines 154-161 provide the detection list but not a numeric density cap.

Issue [13] calibration:

- Clean fixture: `kit/fixtures/validation/anti-ai-smell/01-clean-both-reports/`; non-trip density recorded below threshold.
- Advisory density guide: `per_thousand_words: 10`, `per_paragraph: 2`.

## Failure mode

The report reads like a template expanding itself, with sentence shapes chosen for rhythm rather than substance.
