chart research-language - operator wait 32.3 min, operator turns 1; A=104091 (subagents 3365), B=31506 (subagents unmeasured) output

window 2026-12-17T00:11:45.000Z to 2026-12-17T00:44:05.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/63dcda90-70a1-4079-a745-80993b3d3808.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 42
  average context per call 267459
  working minutes 32.3
  first turn in window 2026-12-17T00:10:27.451Z 32.3 min (opening reply was split across turns; not the whole map cost)
  input_tokens 79
  output_tokens 100726
  cache_read_input_tokens 10589305
  cache_creation_input_tokens 643903
  subagents calls 2, input_tokens 4, output_tokens 3365, cache_read_input_tokens 6027, cache_creation_input_tokens 101475

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-variant-rounds--/2026-12-16T15-13-20-592Z_7cce220a-baa9-4d98-9e19-08671106b309.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T00-11-45-392Z_f91db18b-7728-4f79-a897-2ddf0f09dd03.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T00-38-11-766Z_964ade72-2f1b-4501-aae8-bffd94b58f86.jsonl):
  models gpt-6.3-astra
  effort high
  turns 4
  calls 87
  average context per call 100328
  working minutes 18.0
  input_tokens 255514
  output_tokens 31506
  cache_read_input_tokens 8473018
  cache_creation_input_tokens 0
  reasoning_output_tokens 3176
  subagents unmeasured (pi)

operator turns
  2026-12-17T00:10:27.451Z 32.3 min, output A=100726 B=31506
  total operator wait 32.3 min
