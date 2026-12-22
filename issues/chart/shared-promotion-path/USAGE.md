chart shared-promotion-path - operator wait 16.1 min, operator turns 1; A=59956 (subagents 0), B=21425 (subagents unmeasured) output

window 2026-12-18T22:21:07.000Z to 2026-12-18T22:37:18.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0487922b-eb17-4d20-aea1-004120f78274.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 66
  average context per call 201027
  working minutes 16.1
  first turn in window 2026-12-18T22:19:38.556Z 16.1 min
  input_tokens 125
  output_tokens 59956
  cache_read_input_tokens 13108267
  cache_creation_input_tokens 159415
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-18T22-21-40-833Z_ad6ae02f-e873-4c46-8035-d462f42336e2.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-18T22-33-42-115Z_5da8927a-7309-4449-9a45-a4cfdbdbd353.jsonl):
  models gpt-6.3-astra
  effort high
  turns 5
  calls 74
  average context per call 75075
  working minutes 9.9
  first turn in window 2026-12-18T22:21:41.505Z 2.6 min
  input_tokens 182571
  output_tokens 21425
  cache_read_input_tokens 5372977
  cache_creation_input_tokens 0
  reasoning_output_tokens 1653
  subagents unmeasured (pi)

operator turns
  2026-12-18T22:19:38.556Z 16.1 min, output A=59956 B=21425
  total operator wait 16.1 min
