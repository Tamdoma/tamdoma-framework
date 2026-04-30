---
rule_id: formatting-tells
category: formatting-density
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

# Formatting Tells Rule

## Rule statement

Cap mechanical formatting patterns that make the rendered report look generated.

## Why this rule exists

Formatting tells are especially visible in client-facing reports. `blader/humanizer` and Wikipedia both identify mechanical boldface, title-case headings, emoji decoration, inline-header lists, and quotation style as recurring AI-output signals.

## Detection list

Authority: parent-seed lines 175-183, `blader/humanizer` sections 15-19 and 26, and Wikipedia oldid 1351749990 formatting sections.

- Title-case internal headings such as `Impact Of Technology And Digitalization`; use sentence case.
- Mechanical bolding inside paragraphs that does not mark genuine label-detail pairs.
- Inline-header bullet lists like `**Bold:** description` above the calibrated density cap.
- Curly quotes and curly apostrophes; use straight quotes.
- Decorative emoji in headings, bullets, or section dividers.
- Hyphenated compound modifiers in normal prose above the calibrated density cap, including `data-driven`, `client-facing`, `real-time`, and `end-to-end`.
- Markdown asterisk emphasis used as a substitute for sentence structure.

## Threshold derivation

state: requires-calibration

Source block: parent-seed lines 175-183 define the detection list and note one allowed-density example, but do not provide numeric caps. Issue [13] must calibrate the caps.

## Failure mode

The report looks like generated Markdown rather than a deliberately formatted audit deliverable.
