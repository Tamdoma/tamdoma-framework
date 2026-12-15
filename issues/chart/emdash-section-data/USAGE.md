chart emdash-section-data - operator wait 24.2 min, operator turns 1; A=66561 (subagents 0), B=30482 (subagents unmeasured) output

window 2026-12-15T10:20:38.000Z to 2026-12-15T10:44:48.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4a1015be-44bf-4866-b215-dfd4b32e3375.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/03fa0882-822d-4dc3-908c-d6b21e0f5d82.jsonl):
  models claude-opus-5-5
  effort medium
  turns 1
  calls 29
  average context per call 246223
  working minutes 24.2
  input_tokens 53
  output_tokens 66561
  cache_read_input_tokens 6674594
  cache_creation_input_tokens 465829
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-emdash-listing-links--/2026-12-14T19-09-39-306Z_31ae9c94-9d47-4c87-91ad-9a4f00261cdf.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-label-period-coverage--/2026-12-15T10-12-42-108Z_78a126e4-f6e6-46b9-87e2-6cd7b5f491ea.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-15T10-18-09-658Z_fb0b3eb5-4ed2-425e-831c-b95142b11ac5.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-emdash-section-data--/2026-12-15T10-22-36-114Z_c558d95f-4e17-49ef-9884-f43b9996ecec.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-emdash-section-data--/2026-12-15T10-38-58-811Z_730b3346-81a7-4441-b3c0-7a2bca5b5a8c.jsonl):
  models gpt-6.3-astra
  effort high
  turns 4
  calls 102
  average context per call 88995
  working minutes 15.9
  input_tokens 234631
  output_tokens 30482
  cache_read_input_tokens 8842814
  cache_creation_input_tokens 0
  reasoning_output_tokens 3014
  subagents unmeasured (pi)

operator turns
  2026-12-15T10:20:18.590Z 24.2 min, output A=66561 B=30482
  total operator wait 24.2 min
