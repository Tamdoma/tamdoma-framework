chart anchor-scroll-settle - operator wait 14.8 min, operator turns 1; A=9949, B=4487, C=unmeasured, D=unmeasured output

window 2026-11-05T10:09:33.000Z to 2026-11-05T10:24:24.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 18bc70d0-f2b3-4e27-9814-97336048e14f):
  models claude-opus-5-5
  effort high
  turns 1
  calls 7
  average context per call 449638
  working minutes 14.8
  first turn in window 2026-11-05T07:43:47.281Z 14.8 min
  input_tokens 21
  output_tokens 9949
  cache_read_input_tokens 3123506
  cache_creation_input_tokens 23938

seat B (harness codex, sessions 01a1ab2e-bb4c-7c53-8bc4-7a25526ac9d2):
  models gpt-6.1-terra
  effort high
  turns 3
  calls 24
  average context per call 38498
  working minutes 2.2
  first turn in window 2026-11-05T10:09:34.208Z 1.2 min
  input_tokens 923948
  cached_input_tokens 897664
  output_tokens 4487
  reasoning_output_tokens 364

seat C: usage unmeasured (01a1ab2e-b70c-72c0-8778-f9d101dd8e2d: session file missing)
seat D: usage unmeasured (unknown harness agy)

operator turns
  2026-11-05T07:43:47.281Z 14.8 min, output A=9949 B=4487
  total operator wait 14.8 min
