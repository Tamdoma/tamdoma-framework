chart slice-refs - operator wait 27.2 min, operator turns 1; A=63452 (subagents 0), B=25162 (subagents unmeasured) output

window 2026-12-17T00:44:54.000Z to 2026-12-17T01:12:05.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/8e050f06-0a73-4720-b8e6-ef5ebd7b73fe.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 35
  average context per call 229263
  working minutes 27.2
  first turn in window 2026-12-17T00:44:43.314Z 27.2 min (opening reply was split across turns; not the whole map cost)
  input_tokens 64
  output_tokens 63452
  cache_read_input_tokens 7595925
  cache_creation_input_tokens 428230
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T00-38-11-766Z_964ade72-2f1b-4501-aae8-bffd94b58f86.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-slice-refs--/2026-12-17T00-46-19-499Z_b45ba05c-8b75-4295-9c05-3338fc30316d.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T01-06-06-075Z_f2562a2b-fe1f-42f9-b6ee-564aa9bc953d.jsonl):
  models gpt-6.3-astra
  effort high
  turns 3
  calls 80
  average context per call 88392
  working minutes 14.1
  input_tokens 236473
  output_tokens 25162
  cache_read_input_tokens 6834877
  cache_creation_input_tokens 0
  reasoning_output_tokens 3748
  subagents unmeasured (pi)

operator turns
  2026-12-17T00:44:43.314Z 27.2 min, output A=65634 B=25162
  total operator wait 27.2 min
