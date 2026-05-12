---
rule_id: filler-substitutions
category: rewrite-suggestion
severity: advisory
binds_to_pass: 2
threshold:
  state: not_applicable
exceptions: []
failure_output:
  blocks_phase: false
  emits_suggested_rewrite: true
  references_caveat: false
---

# Filler Substitutions Rule

## Rule statement

Surface concise replacements for filler phrases during pass 2. Do not block the deliverable on this rule alone.

## Why this rule exists

Filler phrases are useful rewrite opportunities, but the seed assigns this rule to suggested rewrites rather than blocking validation.

## Detection list

Authority: parent-seed lines 198-207 and `blader/humanizer` section 23.

| Remove | Use instead |
|---|---|
| "in order to achieve this goal" | "to achieve this" |
| "due to the fact that" | "because" |
| "at this point in time" | "now" |
| "in the event that" | "if" |
| "has the ability to" | "can" |
| "it is important to note that" | delete; state the fact |

## Threshold derivation

state: not_applicable

Source block: parent-seed lines 198-207 assign advisory rewrite behavior, not a blocking threshold.

## Failure mode

The pass-2 note records concise rewrite opportunities without gating the phase.
