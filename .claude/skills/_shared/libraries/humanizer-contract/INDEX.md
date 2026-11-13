# Humanizer Contract Index

## Rules

| rule_id | category | severity | pass | file |
|---|---|---|---|---|
| chatbot-artifacts | chatbot-leakage | advisory | 2 | rules/chatbot-artifacts.md |
| knowledge-cutoff | chatbot-leakage | advisory | 2 | rules/knowledge-cutoff.md |
| em-dash | punctuation-density | advisory | 2 | rules/em-dash.md |
| banned-words | vocabulary-density | advisory | 2 | rules/banned-words.md |
| formulaic-sentences | sentence-structure-density | advisory | 2 | rules/formulaic-sentences.md |
| promotional-tone | tone-density | advisory | 2 | rules/promotional-tone.md |
| vague-attribution | sourcing-discipline | advisory | 2 | rules/vague-attribution.md |
| hedging | cautious-language-density | advisory | 2 | rules/hedging.md |
| formatting-tells | formatting-density | advisory | 2 | rules/formatting-tells.md |
| filler-substitutions | rewrite-suggestion | advisory | 2 | rules/filler-substitutions.md |
| voice-and-rhythm | voice-heuristic | advisory | 2 | heuristics/voice-and-rhythm.md |

```yaml
resolver: humanizer_contract
rules:
  - rule_id: chatbot-artifacts
    category: chatbot-leakage
    severity: advisory
    binds_to_pass: 2
    file: rules/chatbot-artifacts.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: knowledge-cutoff
    category: chatbot-leakage
    severity: advisory
    binds_to_pass: 2
    file: rules/knowledge-cutoff.md
    threshold:
      state: not_applicable
    failure_output:
      blocks_phase: false
  - rule_id: em-dash
    category: punctuation-density
    severity: advisory
    binds_to_pass: 2
    file: rules/em-dash.md
    threshold:
      state: seeded
    failure_output:
      blocks_phase: false
  - rule_id: banned-words
    category: vocabulary-density
    severity: advisory
    binds_to_pass: 2
    file: rules/banned-words.md
    threshold:
      state: seeded
    failure_output:
      blocks_phase: false
  - rule_id: formulaic-sentences
    category: sentence-structure-density
    severity: advisory
    binds_to_pass: 2
    file: rules/formulaic-sentences.md
    threshold:
      state: seeded
    failure_output:
      blocks_phase: false
  - rule_id: promotional-tone
    category: tone-density
    severity: advisory
    binds_to_pass: 2
    file: rules/promotional-tone.md
    threshold:
      state: seeded
    failure_output:
      blocks_phase: false
  - rule_id: vague-attribution
    category: sourcing-discipline
    severity: advisory
    binds_to_pass: 2
    file: rules/vague-attribution.md
    threshold:
      state: seeded
    failure_output:
      blocks_phase: false
  - rule_id: hedging
    category: cautious-language-density
    severity: advisory
    binds_to_pass: 2
    file: rules/hedging.md
    threshold:
      state: seeded
    failure_output:
      blocks_phase: false
  - rule_id: formatting-tells
    category: formatting-density
    severity: advisory
    binds_to_pass: 2
    file: rules/formatting-tells.md
    threshold:
      state: seeded
    failure_output:
      blocks_phase: false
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

Every rule is `advisory`. Rules bind to pass 2, never block phase completion, and may emit suggested rewrites. Rules with `threshold.state: seeded` carry density numbers as a guide to when a pattern is worth a note, not as a gate.

## Pass contract

Pass 2 asks what still feels AI generated in a finished report. Hits are recorded as review notes with suggested rewrites and do not gate the deliverable.

## Cumulative-signals caveat
No single rule in this contract is dispositive on its own. Em dashes alone are not proof of AI. Banned vocabulary alone is not proof. The contract works on cumulative signals, which is why thresholds are density-based rather than binary. The kit must store this caveat verbatim so future maintainers do not turn a probabilistic checklist into a brittle banlist.
