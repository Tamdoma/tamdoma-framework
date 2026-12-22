chart composition-refs - operator wait 29.3 min, operator turns 1; A=59898 (subagents 0), B=29898 (subagents unmeasured) output

window 2026-12-16T14:11:02.000Z to 2026-12-16T14:40:38.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/38ceb1f8-5e9b-4505-b7f3-d30bc068b807.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 28
  average context per call 234096
  working minutes 29.3
  first turn in window 2026-12-16T14:10:52.922Z 29.3 min (opening reply was split across turns; not the whole map cost)
  input_tokens 53
  output_tokens 59898
  cache_read_input_tokens 6121960
  cache_creation_input_tokens 432670
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-16T14-06-43-665Z_f100a4dc-2ab9-419c-a51d-207da91fe6ea.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-composition-refs--/2026-12-16T14-11-45-289Z_a89dd08e-d92b-4ca3-b3a0-5e62a4962f57.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-composition-refs--/2026-12-16T14-34-30-179Z_b69761cd-6b50-4f7e-94b6-e73ec3d1e522.jsonl):
  models gpt-6.3-astra
  effort high
  turns 5
  calls 90
  average context per call 103651
  working minutes 17.8
  input_tokens 224798
  output_tokens 29898
  cache_read_input_tokens 9103791
  cache_creation_input_tokens 0
  reasoning_output_tokens 6187
  subagents unmeasured (pi)

operator turns
  2026-12-16T14:10:52.922Z 29.3 min, output A=59898 B=29898
  total operator wait 29.3 min
