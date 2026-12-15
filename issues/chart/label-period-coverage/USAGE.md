chart label-period-coverage - operator wait 27.2 min, operator turns 1; A=47081 (subagents 1206), B=34212 (subagents unmeasured) output

window 2026-12-15T09:48:13.000Z to 2026-12-15T10:15:45.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4a1015be-44bf-4866-b215-dfd4b32e3375.jsonl):
  models claude-opus-5-5
  effort medium
  turns 1
  calls 23
  average context per call 271611
  working minutes 27.2
  first turn in window 2026-12-15T09:48:03.277Z 27.2 min
  input_tokens 41
  output_tokens 45875
  cache_read_input_tokens 5970417
  cache_creation_input_tokens 276606
  subagents calls 2, input_tokens 4, output_tokens 1206, cache_read_input_tokens 6400, cache_creation_input_tokens 23778

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-emdash-listing-links--/2026-12-14T19-09-39-306Z_31ae9c94-9d47-4c87-91ad-9a4f00261cdf.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-label-period-coverage--/2026-12-15T09-49-26-351Z_d8fa1aff-16e7-4b47-aaaf-9d96492211f5.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-label-period-coverage--/2026-12-15T10-12-42-108Z_78a126e4-f6e6-46b9-87e2-6cd7b5f491ea.jsonl):
  models gpt-6.3-astra
  effort high
  turns 5
  calls 98
  average context per call 102889
  working minutes 20.9
  input_tokens 208799
  output_tokens 34212
  cache_read_input_tokens 9874327
  cache_creation_input_tokens 0
  reasoning_output_tokens 3127
  subagents unmeasured (pi)

operator turns
  2026-12-15T09:48:03.277Z 27.2 min, output A=45875 B=34212
  total operator wait 27.2 min
