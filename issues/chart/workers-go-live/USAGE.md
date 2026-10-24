chart workers-go-live - operator wait 23.1 min, operator turns 1; A=70369, C=32003, B=10012 output

window 2026-10-21T16:29:28.000Z to 2026-10-21T16:52:45.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions d17e3318-9eb3-4710-b322-957797a54a33):
  models claude-opus-5-5
  effort high
  turns 1
  calls 71
  average context per call 138282
  working minutes 23.1
  first turn in window 2026-10-21T16:28:59.592Z 23.1 min (opening reply was split across turns; not the whole map cost)
  input_tokens 135
  output_tokens 70369
  cache_read_input_tokens 9627432
  cache_creation_input_tokens 190476

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-21T16-32-48-759Z_01a15f4e-e677-729c-ac86-22d18f0021bb.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 5
  calls 45
  average context per call 62001
  working minutes 10.1
  first turn in window 2026-10-21T16:33:09.183Z 3.6 min
  input_tokens 103206
  output_tokens 32003
  cache_read_input_tokens 2686832
  cache_creation_input_tokens 0
  reasoning_output_tokens 17053

seat B (harness codex, sessions 01a15f4e-d6a5-7bd1-abca-6828a1092826):
  models gpt-6.1-sol
  effort medium
  turns 5
  calls 33
  average context per call 75547
  working minutes 4.3
  first turn in window 2026-10-21T16:33:08.471Z 1.7 min
  input_tokens 2493053
  cached_input_tokens 2384512
  output_tokens 10012
  reasoning_output_tokens 845

operator turns
  2026-10-21T16:28:59.592Z 23.1 min, output A=70369 C=32003 B=10012
  total operator wait 23.1 min
