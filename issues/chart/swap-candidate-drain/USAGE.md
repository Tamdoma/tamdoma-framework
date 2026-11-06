chart swap-candidate-drain - operator wait 22.9 min, operator turns 1; A=14367, B=15036, C=unmeasured, D=unmeasured output

window 2026-11-05T08:15:15.000Z to 2026-11-05T08:38:10.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 18bc70d0-f2b3-4e27-9814-97336048e14f):
  models claude-opus-5-5
  effort high
  turns 1
  calls 6
  average context per call 265703
  working minutes 22.9
  first turn in window 2026-11-05T07:43:47.281Z 22.9 min
  input_tokens 15
  output_tokens 14367
  cache_read_input_tokens 1560247
  cache_creation_input_tokens 33958

seat B (harness codex, sessions 01a1aac6-604a-7a32-89f0-dcc07c35cbd0):
  models gpt-6.1-sol
  effort high
  turns 3
  calls 36
  average context per call 75681
  working minutes 9.2
  first turn in window 2026-11-05T08:15:15.682Z 4.6 min
  input_tokens 2724527
  cached_input_tokens 2636544
  output_tokens 15036
  reasoning_output_tokens 5383

seat C: usage unmeasured (01a1aac6-5e6a-72a3-ab59-cb804a8c4e6d: session file missing)
seat D: usage unmeasured (unknown harness agy)

operator turns
  2026-11-05T07:43:47.281Z 22.9 min, output A=14367 B=15036
  total operator wait 22.9 min
