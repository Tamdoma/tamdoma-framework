chart claim-gate-scope - operator wait 20.4 min, operator turns 1; A=16168, B=17067, C=unmeasured, D=unmeasured output

window 2026-11-05T08:38:55.000Z to 2026-11-05T08:59:22.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 18bc70d0-f2b3-4e27-9814-97336048e14f):
  models claude-opus-5-5
  effort high
  turns 1
  calls 4
  average context per call 311055
  working minutes 20.4
  first turn in window 2026-11-05T07:43:47.281Z 20.4 min
  input_tokens 11
  output_tokens 16168
  cache_read_input_tokens 1204784
  cache_creation_input_tokens 39424

seat B (harness codex, sessions 01a1aadc-3244-7b33-a06d-67acc05a81dd):
  models gpt-6.1-sol
  effort high
  turns 3
  calls 33
  average context per call 71028
  working minutes 10.5
  first turn in window 2026-11-05T08:38:55.698Z 4.7 min
  input_tokens 2343925
  cached_input_tokens 2250368
  output_tokens 17067
  reasoning_output_tokens 4963

seat C: usage unmeasured (01a1aadc-307d-7016-8386-6606485761fe: session file missing)
seat D: usage unmeasured (unknown harness agy)

operator turns
  2026-11-05T07:43:47.281Z 20.4 min, output A=16168 B=17067
  total operator wait 20.4 min
