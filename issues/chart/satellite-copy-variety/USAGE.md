chart satellite-copy-variety - operator wait 22.6 min, operator turns 1; A=58054, B=19600 output

window 2026-10-26T16:24:16.000Z to 2026-10-26T16:46:58.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 4d737fc0-e0eb-45da-b809-baebc10805ce):
  models claude-opus-5-5
  effort high
  turns 1
  calls 39
  average context per call 140003
  working minutes 22.6
  first turn in window 2026-10-26T16:23:03.149Z 22.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 73
  output_tokens 58054
  cache_read_input_tokens 5295079
  cache_creation_input_tokens 164964

seat B (harness codex, sessions 01a17907-2a86-7e63-9181-69a45262cae8):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 37
  average context per call 105041
  working minutes 12.2
  first turn in window 2026-10-26T16:25:02.123Z 4.4 min
  input_tokens 3886529
  cached_input_tokens 3753216
  output_tokens 19600
  reasoning_output_tokens 7158

operator turns
  2026-10-26T16:23:03.149Z 22.6 min, output A=58054 B=19600
  total operator wait 22.6 min
