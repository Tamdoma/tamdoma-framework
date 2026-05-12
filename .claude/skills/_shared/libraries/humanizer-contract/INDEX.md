# Humanizer Contract Index

## Rules

| rule_id | category | severity | pass | file |
|---|---|---|---|---|
| chatbot-artifacts | chatbot-leakage | hard-fail | 1 | rules/chatbot-artifacts.md |
| knowledge-cutoff | chatbot-leakage | hard-fail | 1 | rules/knowledge-cutoff.md |
| em-dash | punctuation-density | density-capped | 1 | rules/em-dash.md |
| banned-words | vocabulary-density | density-capped | 1 | rules/banned-words.md |
| formulaic-sentences | sentence-structure-density | density-capped | 1 | rules/formulaic-sentences.md |
| promotional-tone | tone-density | density-capped | 1 | rules/promotional-tone.md |
| vague-attribution | sourcing-discipline | density-capped | 1 | rules/vague-attribution.md |
| hedging | cautious-language-density | density-capped | 1 | rules/hedging.md |
| formatting-tells | formatting-density | density-capped | 1 | rules/formatting-tells.md |
| filler-substitutions | rewrite-suggestion | advisory | 2 | rules/filler-substitutions.md |
| voice-and-rhythm | voice-heuristic | advisory | 2 | heuristics/voice-and-rhythm.md |

```yaml
resolver: humanizer_contract
rules:
  - rule_id: chatbot-artifacts
    category: chatbot-leakage
    severity: hard-fail
    binds_to_pass: 1
    file: rules/chatbot-artifacts.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: true
  - rule_id: knowledge-cutoff
    category: chatbot-leakage
    severity: hard-fail
    binds_to_pass: 1
    file: rules/knowledge-cutoff.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: true
  - rule_id: em-dash
    category: punctuation-density
    severity: density-capped
    binds_to_pass: 1
    file: rules/em-dash.md
    threshold:
      state: requires-calibration
    failure_output:
      blocks_phase: true
  - rule_id: banned-words
    category: vocabulary-density
    severity: density-capped
    binds_to_pass: 1
    file: rules/banned-words.md
    threshold:
      state: requires-calibration
    failure_output:
      blocks_phase: true
  - rule_id: formulaic-sentences
    category: sentence-structure-density
    severity: density-capped
    binds_to_pass: 1
    file: rules/formulaic-sentences.md
    threshold:
      state: requires-calibration
    failure_output:
      blocks_phase: true
  - rule_id: promotional-tone
    category: tone-density
    severity: density-capped
    binds_to_pass: 1
    file: rules/promotional-tone.md
    threshold:
      state: requires-calibration
    failure_output:
      blocks_phase: true
  - rule_id: vague-attribution
    category: sourcing-discipline
    severity: density-capped
    binds_to_pass: 1
    file: rules/vague-attribution.md
    threshold:
      state: requires-calibration
    failure_output:
      blocks_phase: true
  - rule_id: hedging
    category: cautious-language-density
    severity: density-capped
    binds_to_pass: 1
    file: rules/hedging.md
    threshold:
      state: requires-calibration
    failure_output:
      blocks_phase: true
  - rule_id: formatting-tells
    category: formatting-density
    severity: density-capped
    binds_to_pass: 1
    file: rules/formatting-tells.md
    threshold:
      state: requires-calibration
    failure_output:
      blocks_phase: true
  - rule_id: filler-substitutions
    category: rewrite-suggestion
    severity: advisory
    binds_to_pass: 2
    file: rules/filler-substitutions.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: voice-and-rhythm
    category: voice-heuristic
    severity: advisory
    binds_to_pass: 2
    file: heuristics/voice-and-rhythm.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
```

## Severity contract

`hard-fail` rules block pass 1 on any match. They use `threshold.state: not_applicable` and do not carry numeric threshold fields.

`density-capped` rules block pass 1 only when the calibrated threshold is exceeded. They carry `threshold.state` from `seeded`, `external-source`, or `requires-calibration`; rules awaiting [13] calibration keep `TBD` numeric fields in frontmatter and must set `failure_output.references_caveat: true`.

`advisory` rules bind to pass 2, never block phase completion, and may emit suggested rewrites.

## Pass contract

Pass 1 performs deterministic mechanical checks against hard-fail and density-capped rules.

Pass 2 asks what still feels AI generated after pass 1. Advisory hits are recorded as structured evidence and rewrite suggestions, but advisory-only hits do not gate the deliverable.

## Cumulative-signals caveat
No single rule in this contract is dispositive on its own. Em dashes alone are not proof of AI. Banned vocabulary alone is not proof. The contract works on cumulative signals, which is why thresholds are density-based rather than binary. The kit must store this caveat verbatim so future maintainers do not turn a probabilistic checklist into a brittle banlist.
