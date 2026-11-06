chart lens-publish-set - operator wait 18.6 min, operator turns 1; A=22906, B=4148, C=unmeasured, D=unmeasured output

window 2026-11-05T10:38:06.000Z to 2026-11-05T10:56:49.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 18bc70d0-f2b3-4e27-9814-97336048e14f):
  models claude-opus-5-5
  effort high
  turns 1
  calls 18
  average context per call 138056
  working minutes 18.6
  first turn in window 2026-11-05T07:43:47.281Z 18.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 42
  output_tokens 22906
  cache_read_input_tokens 2432234
  cache_creation_input_tokens 52732

seat B (harness codex, sessions 01a1ab49-1764-7bd0-9e9b-cbbdcba53b48):
  models gpt-6.1-terra
  effort high
  turns 3
  calls 20
  average context per call 45221
  working minutes 1.8
  first turn in window 2026-11-05T10:38:06.648Z 0.8 min
  input_tokens 904428
  cached_input_tokens 835200
  output_tokens 4148
  reasoning_output_tokens 295

seat C: usage unmeasured (01a1ab49-1577-7377-ad1f-96e42d073c95: session file missing)
seat D: usage unmeasured (unknown harness agy)

operator turns
  2026-11-05T07:43:47.281Z 18.6 min, output A=22906 B=4148
  total operator wait 18.6 min
