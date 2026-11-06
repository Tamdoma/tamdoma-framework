chart ranked-opening-run - operator wait 21.2 min, operator turns 1; A=12761, B=13763, C=unmeasured, D=unmeasured output

window 2026-11-05T08:59:59.000Z to 2026-11-05T09:21:12.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 18bc70d0-f2b3-4e27-9814-97336048e14f):
  models claude-opus-5-5
  effort high
  turns 1
  calls 5
  average context per call 350620
  working minutes 21.2
  first turn in window 2026-11-05T07:43:47.281Z 21.2 min
  input_tokens 18
  output_tokens 12761
  cache_read_input_tokens 1721595
  cache_creation_input_tokens 31489

seat B (harness codex, sessions 01a1aaef-7b8a-79f0-b47f-6d0ec2374a29):
  models gpt-6.1-sol
  effort high
  turns 3
  calls 31
  average context per call 65525
  working minutes 9.3
  first turn in window 2026-11-05T08:59:59.646Z 4.2 min
  input_tokens 2031283
  cached_input_tokens 1941888
  output_tokens 13763
  reasoning_output_tokens 3943

seat C: usage unmeasured (01a1aaef-79c0-77eb-b2c0-edbf784f659f: session file missing)
seat D: usage unmeasured (unknown harness agy)

operator turns
  2026-11-05T07:43:47.281Z 21.2 min, output A=12761 B=13763
  total operator wait 21.2 min
