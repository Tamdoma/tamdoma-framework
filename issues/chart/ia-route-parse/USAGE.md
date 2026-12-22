chart ia-route-parse - operator wait 13.0 min, operator turns 1; A=39951 (subagents 0), B=9741 (subagents unmeasured) output

window 2026-12-18T22:39:04.000Z to 2026-12-18T22:52:14.964Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b0841bfd-f3cd-41b9-9f34-41c7166c6eee.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 47
  average context per call 161409
  working minutes 13.0
  first turn in window 2026-12-18T22:38:20.356Z 13.0 min
  input_tokens 88
  output_tokens 39951
  cache_read_input_tokens 7468685
  cache_creation_input_tokens 117451
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-18T22-33-42-115Z_5da8927a-7309-4449-9a45-a4cfdbdbd353.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-18T22-42-08-661Z_21b5d96b-1cba-4ba1-8f5e-f8d936512590.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-18T22-49-04-682Z_bd065e64-d4b3-42e4-895d-b157814bc1e1.jsonl):
  models gpt-6.3-astra
  effort high
  turns 3
  calls 38
  average context per call 41657
  working minutes 5.5
  input_tokens 111584
  output_tokens 9741
  cache_read_input_tokens 1471372
  cache_creation_input_tokens 0
  reasoning_output_tokens 680
  subagents unmeasured (pi)

operator turns
  2026-12-18T22:38:20.356Z 13.0 min, output A=39951 B=9741
  total operator wait 13.0 min
