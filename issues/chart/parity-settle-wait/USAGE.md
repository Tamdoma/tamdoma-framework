chart parity-settle-wait - operator wait 18.0 min, operator turns 1; A=41094, B=22922 output

window 2026-11-09T09:17:46.000Z to 2026-11-09T09:36:00.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7fe29346-11d4-4350-9ece-79ad3d13e605.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 45
  average context per call 127155
  working minutes 18.0
  first turn in window 2026-11-09T09:17:36.140Z 18.0 min
  input_tokens 92
  output_tokens 41094
  cache_read_input_tokens 5622944
  cache_creation_input_tokens 98936

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/09/rollout-2026-11-09T10-19-31-01a1bf9b-0906-71c3-8c63-5f1a96ba8681.jsonl):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 39
  average context per call 83574
  working minutes 13.0
  first turn in window 2026-11-09T09:19:31.228Z 8.6 min
  input_tokens 3259375
  cached_input_tokens 3154176
  output_tokens 22922
  reasoning_output_tokens 10052

operator turns
  2026-11-09T09:17:36.140Z 18.0 min, output A=41094 B=22922
  total operator wait 18.0 min
