chart recipient-set-equality - operator wait 12.0 min, operator turns 1; A=11927, B=3752, C=unmeasured, D=unmeasured output

window 2026-11-05T10:25:01.000Z to 2026-11-05T10:37:18.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 18bc70d0-f2b3-4e27-9814-97336048e14f):
  models claude-opus-5-5
  effort high
  turns 1
  calls 15
  average context per call 120514
  working minutes 12.0
  first turn in window 2026-11-05T07:43:47.281Z 12.0 min (opening reply was split across turns; not the whole map cost)
  input_tokens 35
  output_tokens 11927
  cache_read_input_tokens 1717762
  cache_creation_input_tokens 89918

seat B (harness codex, sessions 01a1ab3d-416c-7b71-8713-240a5910a793):
  models gpt-6.1-terra
  effort high
  turns 3
  calls 21
  average context per call 38625
  working minutes 1.9
  first turn in window 2026-11-05T10:25:01.439Z 1.0 min
  input_tokens 811115
  cached_input_tokens 773632
  output_tokens 3752
  reasoning_output_tokens 381

seat C: usage unmeasured (01a1ab3d-3f07-7735-8556-6e769b3f139a: session file missing)
seat D: usage unmeasured (unknown harness agy)

operator turns
  2026-11-05T07:43:47.281Z 12.0 min, output A=11927 B=3752
  total operator wait 12.0 min
