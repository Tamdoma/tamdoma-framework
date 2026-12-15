chart release-workflow-guard - operator wait 3.6 min, operator turns 1; A=11570 (subagents 0), B=2110 (subagents unmeasured) output

window 2026-12-15T10:16:17.000Z to 2026-12-15T10:19:53.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4a1015be-44bf-4866-b215-dfd4b32e3375.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/84e3f330-05ac-4e9c-9be7-9730c76cf74d.jsonl):
  models claude-opus-5-5
  effort medium
  turns 1
  calls 9
  average context per call 147585
  working minutes 3.6
  input_tokens 17
  output_tokens 11570
  cache_read_input_tokens 1201571
  cache_creation_input_tokens 126675
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-emdash-listing-links--/2026-12-14T19-09-39-306Z_31ae9c94-9d47-4c87-91ad-9a4f00261cdf.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-label-period-coverage--/2026-12-15T10-12-42-108Z_78a126e4-f6e6-46b9-87e2-6cd7b5f491ea.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-15T10-18-09-658Z_fb0b3eb5-4ed2-425e-831c-b95142b11ac5.jsonl):
  models gpt-6.3-astra
  effort high
  turns 1
  calls 11
  average context per call 25060
  working minutes 1.2
  input_tokens 35133
  output_tokens 2110
  cache_read_input_tokens 240529
  cache_creation_input_tokens 0
  reasoning_output_tokens 191
  subagents unmeasured (pi)

operator turns
  2026-12-15T10:16:08.528Z 3.6 min, output A=13447 B=2110
  total operator wait 3.6 min
