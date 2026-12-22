chart legacy-ledger-drip - operator wait 28.4 min, operator turns 3; A=114891 (subagents 34124), B=17220 (subagents unmeasured) output

window 2026-12-21T12:45:17.000Z to 2026-12-21T12:58:54.000Z, 2026-12-21T17:56:26.000Z to 2026-12-21T17:57:38.879Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/33de7286-efda-4072-acfc-b1da90be01fe.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1f295117-af46-4636-affb-a5992fe2032e.jsonl):
  models claude-opus-5-5
  effort high
  turns 3
  calls 95
  average context per call 152153
  working minutes 28.4
  first turn in window 2026-12-21T12:45:04.086Z 13.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 183
  output_tokens 80767
  cache_read_input_tokens 14169174
  cache_creation_input_tokens 285186
  subagents calls 21, input_tokens 44, output_tokens 34124, cache_read_input_tokens 2154703, cache_creation_input_tokens 162135

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-21T12-46-28-888Z_1431852d-7944-4cb4-bd97-dc518cef352b.jsonl):
  models gpt-6.3-astra
  effort high
  turns 3
  calls 47
  average context per call 75358
  working minutes 8.5
  first turn in window 2026-12-21T12:46:30.884Z 3.2 min
  input_tokens 119219
  output_tokens 17220
  cache_read_input_tokens 3422585
  cache_creation_input_tokens 0
  reasoning_output_tokens 1008
  subagents unmeasured (pi)

operator turns
  2026-12-21T12:45:04.086Z 13.6 min, output A=0 B=0
  2026-12-21T12:45:04.086Z 13.6 min, output A=76806 B=17220
  2026-12-21T17:55:51.310Z 1.1 min, output A=7149 B=0
  total operator wait 28.4 min
