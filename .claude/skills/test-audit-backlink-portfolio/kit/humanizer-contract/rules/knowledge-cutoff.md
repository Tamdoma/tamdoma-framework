---
rule_id: knowledge-cutoff
category: chatbot-leakage
severity: hard-fail
binds_to_pass: 1
threshold:
  state: not_applicable
exceptions: []
failure_output:
  blocks_phase: true
  emits_suggested_rewrite: false
  references_caveat: false
---

# Knowledge Cutoff Rule

## Rule statement

Hard-fail knowledge-cutoff disclaimers and model-uncertainty phrasing in rendered audit prose.

## Why this rule exists

Planning Fork B deliberately assigns this rule to `hard-fail`: phrases like `as of [date]` and `to the best of my knowledge` are pure chatbot leakage in this report genre. A backlink audit should cite current source pulls, dated studies, patents, or the run manifest instead of narrating a model's knowledge boundary.

## Detection list

Authority: parent-seed line 196 and `blader/humanizer` section 21.

- `as of [date]`
- `based on available information`
- `while specific details are limited`
- `to the best of my knowledge`
- `up to my last training update`

## Threshold derivation

state: not_applicable

Source block: parent-seed line 196 and the implementation synthesis assign hard-fail behavior. Any match blocks pass 1.

## Failure mode

The report exposes model framing instead of analyst evidence.
