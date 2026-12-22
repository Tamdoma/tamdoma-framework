chart docs-match-code - operator wait 7.0 min, operator turns 1; A=27259 (subagents 0), B=5487 (subagents unmeasured) output

window 2026-12-17T22:45:15.000Z to 2026-12-17T22:52:35.203Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/31b70a2f-41f9-435a-8ca3-cbc1c979528d.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/32c69325-0ae0-46f2-b382-8cc0d62b0cbb.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 43
  average context per call 145354
  working minutes 7.0
  input_tokens 81
  output_tokens 27259
  cache_read_input_tokens 6152922
  cache_creation_input_tokens 97220
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T22-40-17-739Z_02a78e6e-6516-421f-bc54-df5bbb5c344c.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T22-46-28-055Z_fbcc21a2-2d14-4bbe-b950-0f3d8fbb9f68.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T22-50-33-357Z_93eb159d-ca96-4231-ad24-6f4feb945b78.jsonl):
  models gpt-6.3-astra
  effort high
  turns 3
  calls 29
  average context per call 28568
  working minutes 3.0
  input_tokens 74463
  output_tokens 5487
  cache_read_input_tokens 754006
  cache_creation_input_tokens 0
  reasoning_output_tokens 220
  subagents unmeasured (pi)

operator turns
  2026-12-17T22:44:52.385Z 7.0 min, output A=27259 B=5487
  total operator wait 7.0 min
