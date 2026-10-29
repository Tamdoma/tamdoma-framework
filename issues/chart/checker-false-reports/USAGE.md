chart checker-false-reports - operator wait 33.1 min, operator turns 1; A=58249, B=36349, C=43205 output

window 2026-10-28T20:53:48.000Z to 2026-10-28T21:26:57.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions e092df7f-5c00-4ef3-82ff-54cc8fca4fce):
  models claude-opus-5-5
  effort high
  turns 1
  calls 58
  average context per call 152822
  working minutes 33.1
  first turn in window 2026-10-28T20:53:34.451Z 33.1 min
  input_tokens 111
  output_tokens 58249
  cache_read_input_tokens 8700934
  cache_creation_input_tokens 162655

seat B (harness codex, sessions 01a1844a-b4b9-79d1-ad86-71bfeaeec5eb):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 44
  average context per call 102891
  working minutes 18.8
  first turn in window 2026-10-28T20:57:55.397Z 9.1 min
  input_tokens 4527185
  cached_input_tokens 4415104
  output_tokens 36349
  reasoning_output_tokens 17848

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-28T20-54-14-601Z_01a1844a-c349-718d-afd6-b6eb4816879a.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 4
  calls 44
  average context per call 66029
  working minutes 12.6
  first turn in window 2026-10-28T20:57:56.106Z 5.7 min
  input_tokens 110139
  output_tokens 43205
  cache_read_input_tokens 2795132
  cache_creation_input_tokens 0
  reasoning_output_tokens 22125

operator turns
  2026-10-28T20:53:34.451Z 33.1 min, output A=58249 B=36349 C=43205
  total operator wait 33.1 min
