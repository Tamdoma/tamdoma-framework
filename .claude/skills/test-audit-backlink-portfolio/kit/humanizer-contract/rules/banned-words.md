---
rule_id: banned-words
category: vocabulary-density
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

state: requires-calibration

Source block: parent-seed lines 137-152 require a per-thousand-words threshold but do not provide the numeric cap. Issue [13] must calibrate the cap.

## Failure mode

The prose sounds assembled from generic AI vocabulary instead of grounded audit observations.
