---
rule_id: voice-and-rhythm
category: voice-heuristic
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

# Voice And Rhythm Heuristic

## Rule statement

Surface voice and rhythm concerns during pass 2. These findings never block the deliverable by themselves.

## Why this rule exists

The parent seed marks these judgments as subjective. They help the reviewer notice whether the report has a real analyst voice after pass 1 removes mechanical tells.

## Detection list

Authority: parent-seed lines 209-215 and `blader/humanizer` sections "PERSONALITY AND SOUL" and "Voice Calibration".

- Sentence lengths are metronomic rather than deliberately varied.
- The report neutrally lists facts where a grounded analyst reaction would be clearer.
- First person is absent where honest analyst framing would help.
- Complexity is acknowledged generically rather than specifically.
- Contractions are absent even where natural B2B prose would use them.
- The prose has no opinions, edge, or lived judgment after all mechanical tells are removed.

## Threshold derivation

state: not_applicable

Source block: parent-seed lines 209-215 assign pass-2 advisory behavior. No blocking threshold applies.

## Failure mode

The pass-2 structured note records what still feels generated and suggests a human rewrite direction.
