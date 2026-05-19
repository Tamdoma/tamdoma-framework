# Humanizer + Paragraph Structure Validator Index

## Rule Families

| family | source | purpose |
|---|---|---|
| humanizer | `.claude/skills/_shared/libraries/humanizer-contract/` | Deterministic pass-1 anti-AI-smell rules. |
| paragraph-structure | `.claude/skills/write-content/subroutines/structure/paragraph-validation.md` | Deterministic paragraph rhythm and readability checks. |

## Rules

| rule_id | family | severity | adapter |
|---|---|---|---|
| chatbot-artifacts | humanizer | hard-fail | `kit/rules/chatbot-artifacts.yaml` |
| knowledge-cutoff | humanizer | hard-fail | `kit/rules/knowledge-cutoff.yaml` |
| em-dash | humanizer | density-capped | `kit/rules/em-dash.yaml` |
| banned-words | humanizer | density-capped | `kit/rules/banned-words.yaml` |
| formulaic-sentences | humanizer | density-capped | `kit/rules/formulaic-sentences.yaml` |
| promotional-tone | humanizer | density-capped | `kit/rules/promotional-tone.yaml` |
| vague-attribution | humanizer | density-capped | `kit/rules/vague-attribution.yaml` |
| hedging | humanizer | density-capped | `kit/rules/hedging.yaml` |
| formatting-tells | humanizer | density-capped | `kit/rules/formatting-tells.yaml` |
| paragraph-structure | paragraph-structure | hard-fail | `kit/rules/paragraph-structure.yaml` |
