chart ranked-provider-lists - operator wait 15.2 min, operator turns 1; A=16322, B=6875, C=37603 output

window 2026-11-04T12:50:41.000Z to 2026-11-04T13:06:03.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 18bc70d0-f2b3-4e27-9814-97336048e14f):
  models claude-opus-5-5
  effort high
  turns 1
  calls 12
  average context per call 332988
  working minutes 15.2
  first turn in window 2026-11-04T11:55:24.105Z 15.2 min
  input_tokens 29
  output_tokens 16322
  cache_read_input_tokens 3964923
  cache_creation_input_tokens 30902

seat B (harness codex, sessions 01a1a69b-4e18-7040-b40f-698f28d5f23b):
  models gpt-6.1-sol
  effort high
  turns 2
  calls 13
  average context per call 103418
  working minutes 3.1
  first turn in window 2026-11-04T12:49:21.284Z 2.3 min
  input_tokens 1344431
  cached_input_tokens 1308544
  output_tokens 6875
  reasoning_output_tokens 1767

seat C (harness claude, sessions ac3828b1-5dda-4396-a9c6-4f1716fb1316):
  models claude-fable-5-1
  effort high
  turns 3
  calls 39
  average context per call 120528
  working minutes 13.4
  first turn in window 2026-11-04T12:50:42.288Z 5.9 min
  input_tokens 1158
  output_tokens 37603
  cache_read_input_tokens 4590023
  cache_creation_input_tokens 109410

operator turns
  2026-11-04T11:55:24.105Z 15.2 min, output A=16322 B=6875 C=37603
  total operator wait 15.2 min
