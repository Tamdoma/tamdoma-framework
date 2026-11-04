chart rerun-promotion - operator wait 13.4 min, operator turns 1; A=20015, B=171, C=41817 output

window 2026-11-04T12:16:59.000Z to 2026-11-04T12:30:42.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 18bc70d0-f2b3-4e27-9814-97336048e14f):
  models claude-opus-5-5
  effort high
  turns 1
  calls 17
  average context per call 263918
  working minutes 13.4
  first turn in window 2026-11-04T11:55:24.105Z 13.4 min
  input_tokens 40
  output_tokens 20015
  cache_read_input_tokens 4447284
  cache_creation_input_tokens 39285

seat B (harness codex, sessions 01a1a672-107f-7212-b1db-cc94cbcf6cdc):
  turns 1
  calls 2
  average context per call 94843
  working minutes 0.2
  first turn in window 2026-11-04T12:14:37.722Z 0.2 min
  input_tokens 189686
  cached_input_tokens 189184
  output_tokens 171
  reasoning_output_tokens 55

seat C (harness claude, sessions 40a1e938-400c-4d73-a1d4-0f82cd05ded6):
  models claude-fable-5-1
  effort high
  turns 4
  calls 31
  average context per call 112363
  working minutes 10.1
  first turn in window 2026-11-04T12:17:17.226Z 4.8 min
  input_tokens 872
  output_tokens 41817
  cache_read_input_tokens 3390418
  cache_creation_input_tokens 91976

operator turns
  2026-11-04T11:55:24.105Z 13.4 min, output A=20015 B=171 C=41817
  total operator wait 13.4 min
