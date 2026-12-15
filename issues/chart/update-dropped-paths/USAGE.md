chart update-dropped-paths - operator wait 22.9 min, operator turns 2; A=57463 (subagents 0), B=32209 (subagents unmeasured) output

window 2026-12-14T18:29:32.000Z to 2026-12-14T18:36:25.000Z, 2026-12-14T18:37:07.000Z to 2026-12-14T18:53:07.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f0d283d9-9925-489f-9bb8-0fc9601e506e.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7b20ad9d-74d4-4506-8e68-bdf81c677086.jsonl):
  models claude-opus-5-5
  effort medium
  turns 2
  calls 70
  average context per call 158684
  working minutes 22.9
  first turn in window 2026-12-14T18:28:01.875Z 6.9 min
  input_tokens 135
  output_tokens 57463
  cache_read_input_tokens 10955538
  cache_creation_input_tokens 152223
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-14T18-29-56-234Z_a23dedbe-47a2-4d45-a812-9ccf61d9890f.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-update-dropped-paths--/2026-12-14T18-49-22-124Z_dadd12a2-0527-44e5-a057-827e8132bfe7.jsonl):
  models gpt-6.3-astra
  effort high
  turns 6
  calls 88
  average context per call 96034
  working minutes 14.6
  first turn in window 2026-12-14T18:29:58.514Z 5.2 min
  input_tokens 222143
  output_tokens 32209
  cache_read_input_tokens 8228863
  cache_creation_input_tokens 0
  reasoning_output_tokens 1918
  subagents unmeasured (pi)

operator turns
  2026-12-14T18:28:01.875Z 6.9 min, output A=14117 B=12388
  2026-12-14T18:36:42.147Z 16.0 min, output A=45865 B=19821
  total operator wait 22.9 min
