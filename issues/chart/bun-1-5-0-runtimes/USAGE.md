chart bun-1-5-0-runtimes - operator wait 4.5 min, operator turns 4; A=11936 (subagents 0), B=5325 (subagents unmeasured) output

window 2026-12-24T17:09:07.000Z to 2026-12-24T17:21:23.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1f295117-af46-4636-affb-a5992fe2032e.jsonl):
  models claude-opus-5-6
  effort high
  turns 4
  calls 13
  average context per call 244764
  working minutes 4.5
  first turn in window 2026-12-24T17:05:20.046Z 1.1 min
  input_tokens 30
  output_tokens 11936
  cache_read_input_tokens 3159016
  cache_creation_input_tokens 22889
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-21T17-59-52-216Z_a54e7480-700c-44e3-805e-2da94ffa28f5.jsonl):
  models gpt-6.3-astra
  effort high
  turns 2
  calls 22
  average context per call 104698
  working minutes 3.7
  first turn in window 2026-12-24T17:12:26.775Z 3.3 min
  input_tokens 30188
  output_tokens 5325
  cache_read_input_tokens 2273176
  cache_creation_input_tokens 0
  reasoning_output_tokens 290
  subagents unmeasured (pi)

operator turns
  2026-12-24T17:05:20.046Z 1.1 min, output A=6621 B=0
  2026-12-24T17:12:04.636Z 0.4 min, output A=2337 B=4718
  2026-12-24T17:15:42.309Z 0.0 min, output A=95 B=57
  2026-12-24T17:18:27.715Z 2.9 min, output A=4314 B=550
  total operator wait 4.5 min
