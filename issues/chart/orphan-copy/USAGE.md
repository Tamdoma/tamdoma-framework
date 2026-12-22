chart orphan-copy - operator wait 41.5 min, operator turns 1; A=96433 (subagents 0), B=28898 (subagents unmeasured) output

window 2026-12-17T01:13:00.000Z to 2026-12-17T01:54:35.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e815de45-b5bc-4e04-b895-9600786d4ef3.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 64
  average context per call 253406
  working minutes 41.5
  first turn in window 2026-12-17T01:12:47.850Z 41.5 min (opening reply was split across turns; not the whole map cost)
  input_tokens 115
  output_tokens 96433
  cache_read_input_tokens 15610230
  cache_creation_input_tokens 607624
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T01-06-06-075Z_f2562a2b-fe1f-42f9-b6ee-564aa9bc953d.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T01-14-46-160Z_70ae5385-11e0-4b74-ade0-1ea50692ffc0.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T01-44-51-888Z_6ec1333e-90bd-4fc2-a92d-ff04a0ca0c90.jsonl):
  models gpt-6.3-astra
  effort high
  turns 3
  calls 91
  average context per call 93246
  working minutes 17.6
  input_tokens 250385
  output_tokens 28898
  cache_read_input_tokens 8234961
  cache_creation_input_tokens 0
  reasoning_output_tokens 3526
  subagents unmeasured (pi)

operator turns
  2026-12-17T01:12:47.850Z 41.5 min, output A=96433 B=28898
  total operator wait 41.5 min
