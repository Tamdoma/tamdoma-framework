chart link-plan-drift - operator wait 37.6 min, operator turns 1; A=106093, B=58047 output

window 2026-11-08T13:28:55.000Z to 2026-11-08T14:06:40.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1ae36dec-522d-45b2-88df-3d9fbe510d51.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 95
  average context per call 204502
  working minutes 37.6
  first turn in window 2026-11-08T13:28:12.618Z 37.6 min
  input_tokens 198
  output_tokens 106093
  cache_read_input_tokens 19212158
  cache_creation_input_tokens 215361

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/08/rollout-2026-11-08T14-30-03-01a1bb5a-0ecb-7972-ad82-2beaf2a7130b.jsonl):
  models gpt-6.1-sol
  effort high
  turns 11
  calls 83
  average context per call 148979
  working minutes 25.2
  first turn in window 2026-11-08T13:30:03.988Z 3.0 min
  input_tokens 12365286
  cached_input_tokens 11952000
  output_tokens 58047
  reasoning_output_tokens 27045

operator turns
  2026-11-08T13:28:12.618Z 37.6 min, output A=106093 B=58047
  total operator wait 37.6 min
