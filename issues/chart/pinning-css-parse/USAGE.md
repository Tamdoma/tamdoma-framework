chart pinning-css-parse - operator wait 15.5 min, operator turns 1; A=8100, B=4305, C=unmeasured, D=unmeasured output

window 2026-11-05T09:53:02.000Z to 2026-11-05T10:08:36.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 18bc70d0-f2b3-4e27-9814-97336048e14f):
  models claude-opus-5-5
  effort high
  turns 1
  calls 4
  average context per call 427425
  working minutes 15.5
  first turn in window 2026-11-05T07:43:47.281Z 15.5 min
  input_tokens 11
  output_tokens 8100
  cache_read_input_tokens 1687447
  cache_creation_input_tokens 22243

seat B (harness codex, sessions 01a1ab1f-3534-7ef1-b191-c2e7763de4a5):
  models gpt-6.1-terra
  effort high
  turns 3
  calls 21
  average context per call 38036
  working minutes 1.9
  first turn in window 2026-11-05T09:53:02.457Z 0.9 min
  input_tokens 798752
  cached_input_tokens 773504
  output_tokens 4305
  reasoning_output_tokens 390

seat C: usage unmeasured (01a1ab1f-332d-7753-9674-f17cd602b17e: session file missing)
seat D: usage unmeasured (unknown harness agy)

operator turns
  2026-11-05T07:43:47.281Z 15.5 min, output A=8100 B=4305
  total operator wait 15.5 min
