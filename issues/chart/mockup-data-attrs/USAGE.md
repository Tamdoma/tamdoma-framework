chart mockup-data-attrs - operator wait 11.0 min, operator turns 1; A=30786, B=10477 output

window 2026-10-26T19:44:36.000Z to 2026-10-26T19:55:54.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 02b3f30b-8294-4218-af7b-635755dbf162):
  models claude-opus-5-5
  effort high
  turns 1
  calls 33
  average context per call 143196
  working minutes 11.0
  first turn in window 2026-10-26T19:44:26.087Z 11.0 min
  input_tokens 62
  output_tokens 30786
  cache_read_input_tokens 4611876
  cache_creation_input_tokens 113531

seat B (harness codex, sessions 01a179ae-6ac9-7431-bbf1-dd8847ac7547 + 01a179bf-cc1f-7aa2-97b3-53f44eab8a63):
  models gpt-6.1-sol
  effort high
  turns 3
  calls 19
  average context per call 55737
  working minutes 5.6
  input_tokens 1058997
  cached_input_tokens 980352
  output_tokens 10477
  reasoning_output_tokens 4286

operator turns
  2026-10-26T19:44:26.087Z 11.0 min, output A=30786 B=10477
  total operator wait 11.0 min
