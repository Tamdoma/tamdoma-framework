chart rewrite-candidate - operator wait 13.9 min, operator turns 1; A=32719, C=20231, B=4062 output

window 2026-10-21T09:28:58.000Z to 2026-10-21T09:43:07.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions a4a31375-7599-465f-8f65-1987ab33d13d):
  models claude-opus-5-5
  effort high
  turns 1
  calls 40
  average context per call 118662
  working minutes 13.9
  first turn in window 2026-10-21T09:28:44.155Z 13.9 min
  input_tokens 75
  output_tokens 32719
  cache_read_input_tokens 4661451
  cache_creation_input_tokens 84948

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-21T09-29-14-125Z_01a15dcb-1a8d-726b-899e-cbe83488b754.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 3
  calls 43
  average context per call 55443
  working minutes 8.7
  first turn in window 2026-10-21T09:31:12.120Z 4.4 min
  input_tokens 87576
  output_tokens 20231
  cache_read_input_tokens 2296456
  cache_creation_input_tokens 0
  reasoning_output_tokens 10288

seat B (harness codex, sessions 01a15dcb-0bbb-7271-9550-a395da016a6f):
  models gpt-6.1-sol
  effort medium
  turns 3
  calls 19
  average context per call 49897
  working minutes 2.0
  first turn in window 2026-10-21T09:31:11.511Z 1.2 min
  input_tokens 948047
  cached_input_tokens 880512
  output_tokens 4062
  reasoning_output_tokens 336

operator turns
  2026-10-21T09:28:44.155Z 13.9 min, output A=32719 C=20231 B=4062
  total operator wait 13.9 min
