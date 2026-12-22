chart site-check-truth - operator wait 27.5 min, operator turns 1; A=81114 (subagents 0), B=36008 (subagents unmeasured) output

window 2026-12-17T22:04:43.000Z to 2026-12-17T22:32:23.271Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/31b70a2f-41f9-435a-8ca3-cbc1c979528d.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 33
  average context per call 258696
  working minutes 27.5
  first turn in window 2026-12-17T22:04:36.346Z 27.5 min (opening reply was split across turns; not the whole map cost)
  input_tokens 59
  output_tokens 81114
  cache_read_input_tokens 7935549
  cache_creation_input_tokens 601368
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T22-08-16-105Z_6ba45d50-2ac6-4019-a539-611c776a4242.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T22-27-57-726Z_5c460847-c192-4725-9cc2-a6c90c5492ba.jsonl):
  models gpt-6.3-astra
  effort high
  turns 5
  calls 113
  average context per call 89582
  working minutes 16.8
  first turn in window 2026-12-17T22:08:16.762Z 3.1 min
  input_tokens 248991
  output_tokens 36008
  cache_read_input_tokens 9873822
  cache_creation_input_tokens 0
  reasoning_output_tokens 4115
  subagents unmeasured (pi)

operator turns
  2026-12-17T22:04:36.346Z 27.5 min, output A=81114 B=36008
  total operator wait 27.5 min
