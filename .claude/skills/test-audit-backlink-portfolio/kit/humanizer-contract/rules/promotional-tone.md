---
rule_id: promotional-tone
category: tone-density
severity: density-capped
binds_to_pass: 1
threshold:
  state: seeded
  per_thousand_words: 10
  per_paragraph: 2
exceptions: []
failure_output:
  blocks_phase: true
  emits_suggested_rewrite: false
  references_caveat: true
---

# Promotional Tone Rule

## Rule statement

Cap promotional language and significance inflation in audit prose.

## Why this rule exists

Backlink audit reports should state evidence and judgment plainly. Wikipedia's source-of-record summary and `blader/humanizer` both treat inflated significance, legacy framing, and advertisement-like prose as common AI-writing signals.

## Detection list

Authority: parent-seed lines 163-169, `blader/humanizer` sections 1 and 4, and Wikipedia oldid 1351749990 sections on undue significance and promotional language.

```text
nestled, in the heart of, rich cultural heritage, natural beauty, groundbreaking,
renowned, diverse array, profound, must-visit, evolving landscape, indelible mark,
turning point, setting the stage for, stands as a testament
```

Also flag generic significance claims such as `vital role`, `pivotal moment`, `underscores its importance`, `reflects broader`, `contributing to`, and `deeply rooted` when they are not tied to specific evidence.

## Threshold derivation

state: seeded

Source block: parent-seed lines 163-169 and external source sections provide detection vocabulary but no numeric threshold.

Issue [13] calibration:

- Clean fixture: `kit/fixtures/validation/anti-ai-smell/01-clean-both-reports/`; non-trip density recorded below threshold.
- Failure fixture: `kit/fixtures/validation/anti-ai-smell/09-client-promotional-tone/`; trip density recorded above threshold.
- Selected cap: `per_thousand_words: 10`, `per_paragraph: 2`.

## Failure mode

The report inflates ordinary audit findings into promotional or legacy language instead of showing concrete backlink evidence.
