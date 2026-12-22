chart prime-project-name - operator wait 10.1 min, operator turns 1; A=41105 (subagents 0), B=8398 (subagents unmeasured) output

window 2026-12-17T22:33:52.000Z to 2026-12-17T22:44:07.145Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/31b70a2f-41f9-435a-8ca3-cbc1c979528d.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/04e56fa6-e824-4291-9c9f-591282d9e9bc.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 46
  average context per call 162424
  working minutes 10.1
  input_tokens 87
  output_tokens 41105
  cache_read_input_tokens 7349252
  cache_creation_input_tokens 122145
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T22-27-57-726Z_5c460847-c192-4725-9cc2-a6c90c5492ba.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-prime-project-name--/2026-12-17T22-35-07-437Z_337147d4-1e26-4a23-9eec-d99277c3cea0.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T22-40-17-739Z_02a78e6e-6516-421f-bc54-df5bbb5c344c.jsonl):
  models gpt-6.3-astra
  effort high
  turns 3
  calls 39
  average context per call 40645
  working minutes 4.5
  input_tokens 112529
  output_tokens 8398
  cache_read_input_tokens 1472617
  cache_creation_input_tokens 0
  reasoning_output_tokens 540
  subagents unmeasured (pi)

operator turns
  2026-12-17T22:33:20.956Z 10.1 min, output A=41105 B=8398
  total operator wait 10.1 min
