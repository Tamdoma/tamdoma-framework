---
rule_id: banned-words
category: vocabulary-density
severity: density-capped
binds_to_pass: 1
threshold:
  state: seeded
  per_thousand_words: 18
  per_paragraph: 3
exceptions: []
failure_output:
  blocks_phase: true
  emits_suggested_rewrite: false
  references_caveat: true
---

# Banned Words Rule

## Rule statement

Cap density of high-frequency AI vocabulary and preserve the era-clustered companion lists as append-only maintenance data.

## Why this rule exists

The parent seed treats these words as model-drift signals that matter when they cluster. `blader/humanizer` also identifies overused AI vocabulary, including `crucial`, `delve`, `pivotal`, `showcase`, and related terms.

## Detection list

Authority: parent-seed lines 137-152 and `blader/humanizer` section "7. Overused AI Vocabulary Words".

High-frequency list:

```text
actually, additionally, align with, bolstered, boasts, comprehensive, crucial,
delve, emphasizing, enduring, enhance, fostering, garner, highlight, highlighting,
interplay, intricate, intricacies, key (as filler adjective), landscape (as
abstraction), leverage, meticulous, meticulously, optimise/optimize, pivotal,
robust, showcase, showcasing, tapestry, testament, underscore, valuable, vibrant,
vital
```

Era-clustered companion lists:

- 2023 to mid 2024: delve, tapestry, boasts, pivotal, meticulous.
- Mid 2024 to mid 2025: align with, fostering, showcasing, enhance.
- Mid 2025 onward: highlighting, emphasizing, showcasing.

## Threshold derivation

state: seeded

Source block: parent-seed lines 137-152 require a per-thousand-words threshold but do not provide the numeric cap.

Issue [13] calibration:

- Clean fixture: `kit/fixtures/validation/anti-ai-smell/01-clean-both-reports/`; non-trip density recorded below threshold.
- Failure fixtures: `kit/fixtures/validation/anti-ai-smell/04-team-banned-words-density/` and `kit/fixtures/validation/anti-ai-smell/05-client-banned-words-density/`; trip density recorded above threshold.
- Selected cap: `per_thousand_words: 18`, `per_paragraph: 3`.

## Failure mode

The prose sounds assembled from generic AI vocabulary instead of grounded audit observations.
