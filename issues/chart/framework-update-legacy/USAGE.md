chart framework-update-legacy - operator wait 23.9 min, operator turns 1; A=73638, B=13984, D=89978 output

window 2026-11-21T01:15:39.000Z to 2026-11-21T01:39:31.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/88324d46-01e5-4ccc-a439-bf2a5e260964.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 75
  average context per call 174795
  working minutes 23.9
  first turn in window 2026-11-21T01:15:11.914Z 23.9 min
  input_tokens 151
  output_tokens 73638
  cache_read_input_tokens 12940996
  cache_creation_input_tokens 168489

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/21/rollout-2026-11-21T02-18-17-01a1fbae-c6f6-71e3-8174-29bd60c60e0b.jsonl):
  models gpt-6.2-astra
  effort high
  turns 3
  calls 35
  average context per call 79434
  working minutes 6.6
  first turn in window 2026-11-21T01:18:18.041Z 4.4 min
  input_tokens 2780182
  cached_input_tokens 2683904
  output_tokens 13984
  reasoning_output_tokens 1487

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/01cda001-087f-4b96-a96e-b2eb03bbefdd.jsonl):
  models claude-fable-5-2
  effort high
  turns 3
  calls 38
  average context per call 178248
  working minutes 15.5
  first turn in window 2026-11-21T01:18:20.160Z 11.4 min
  input_tokens 75
  output_tokens 89978
  cache_read_input_tokens 6549320
  cache_creation_input_tokens 224047

operator turns
  2026-11-21T01:15:11.914Z 23.9 min, output A=73638 B=13984 D=89978
  total operator wait 23.9 min
