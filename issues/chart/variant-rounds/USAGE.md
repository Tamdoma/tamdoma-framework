chart variant-rounds - operator wait 25.7 min, operator turns 1; A=90109 (subagents 0), B=30818 (subagents unmeasured) output

window 2026-12-16T14:54:07.000Z to 2026-12-16T15:19:50.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/63dcda90-70a1-4079-a745-80993b3d3808.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 40
  average context per call 230510
  working minutes 25.7
  first turn in window 2026-12-16T14:53:33.515Z 25.7 min (opening reply was split across turns; not the whole map cost)
  input_tokens 73
  output_tokens 90109
  cache_read_input_tokens 8726685
  cache_creation_input_tokens 493640
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-16T14-51-37-947Z_52c0eb81-06b2-4672-b790-a7aa1d893526.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-variant-rounds--/2026-12-16T14-55-05-557Z_dbfebcd7-7256-497a-9e04-403c97ff8a63.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-variant-rounds--/2026-12-16T15-13-20-592Z_7cce220a-baa9-4d98-9e19-08671106b309.jsonl):
  models gpt-6.3-astra
  effort high
  turns 3
  calls 89
  average context per call 107707
  working minutes 17.3
  input_tokens 270174
  output_tokens 30818
  cache_read_input_tokens 9315774
  cache_creation_input_tokens 0
  reasoning_output_tokens 3313
  subagents unmeasured (pi)

operator turns
  2026-12-16T14:53:33.515Z 25.7 min, output A=90109 B=30818
  total operator wait 25.7 min
