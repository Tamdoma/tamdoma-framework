chart pr-blueprint-skills - operator wait 20.0 min, operator turns 1; A=92146 (subagents 30532), B=22668 (subagents unmeasured) output

window 2026-12-13T08:09:06.000Z to 2026-12-13T08:29:08.209Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c7255f37-e8b4-4fd4-802d-a9eb6379b63e.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/6fbb4345-cb91-43a9-ae99-5140c7b7d1dc.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 93
  average context per call 164214
  working minutes 20.0
  input_tokens 181
  output_tokens 61614
  cache_read_input_tokens 15114732
  cache_creation_input_tokens 156969
  subagents calls 29, input_tokens 58, output_tokens 30532, cache_read_input_tokens 1939106, cache_creation_input_tokens 107757

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-reachable-lessons-slots-merged--/2026-12-13T08-04-57-599Z_1c31f861-a3bf-46b2-b340-ca129c03abd4.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-pr-blueprint-skills--/2026-12-13T08-09-34-586Z_ccfdcbee-4e31-4df7-8b0a-11a3e9a2623a.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-pr-blueprint-skills--/2026-12-13T08-23-29-304Z_da64dae7-f971-4127-be69-3c68e7f5ca90.jsonl):
  models gpt-6.3-astra
  effort high
  turns 5
  calls 77
  average context per call 65416
  working minutes 13.4
  input_tokens 172779
  output_tokens 22668
  cache_read_input_tokens 4864256
  cache_creation_input_tokens 0
  reasoning_output_tokens 1928
  subagents unmeasured (pi)

operator turns
  2026-12-13T08:08:44.696Z 20.0 min, output A=61614 B=22668
  total operator wait 20.0 min
