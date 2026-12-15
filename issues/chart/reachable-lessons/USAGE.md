chart reachable-lessons - operator wait 25.9 min, operator turns 2; A=102097 (subagents 0), B=26107 (subagents unmeasured) output

window 2026-12-13T07:41:08.000Z to 2026-12-13T07:46:39.000Z, 2026-12-13T07:47:32.000Z to 2026-12-13T08:07:55.108Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c7255f37-e8b4-4fd4-802d-a9eb6379b63e.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/773009ba-7dc3-4476-947e-05d3e7667d18.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 117
  average context per call 160756
  working minutes 25.9
  first turn in window 2026-12-13T07:39:26.764Z 5.5 min
  input_tokens 235
  output_tokens 102097
  cache_read_input_tokens 18593300
  cache_creation_input_tokens 214903
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-13T07-41-57-777Z_cfa9ea20-143a-49ab-9c34-501b9fb48488.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-reachable-lessons-slots-merged--/2026-12-13T08-04-57-599Z_1c31f861-a3bf-46b2-b340-ca129c03abd4.jsonl):
  models gpt-6.3-astra
  effort high
  turns 8
  calls 89
  average context per call 76669
  working minutes 14.9
  first turn in window 2026-12-13T07:41:59.213Z 3.9 min
  input_tokens 148337
  output_tokens 26107
  cache_read_input_tokens 6675200
  cache_creation_input_tokens 0
  reasoning_output_tokens 1762
  subagents unmeasured (pi)

operator turns
  2026-12-13T07:39:26.764Z 5.5 min, output A=17680 B=7450
  2026-12-13T07:47:08.096Z 20.4 min, output A=84994 B=18657
  total operator wait 25.9 min
