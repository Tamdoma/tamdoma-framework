chart emdash-convert-parity - operator wait 17.0 min, operator turns 1; A=64402, B=19783 output

window 2026-10-27T21:14:37.000Z to 2026-10-27T21:31:49.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions b4c88cc6-269f-4e65-99c4-5e31d7e079a3):
  models claude-opus-5-5
  effort high
  turns 1
  calls 73
  average context per call 167556
  working minutes 17.0
  first turn in window 2026-10-27T21:14:24.499Z 17.0 min
  input_tokens 138
  output_tokens 64402
  cache_read_input_tokens 12075170
  cache_creation_input_tokens 156293

seat B (harness codex, sessions 01a17f37-3e83-7ac3-8a67-7d1c66e727cd):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 38
  average context per call 123502
  working minutes 8.7
  first turn in window 2026-10-27T21:15:41.247Z 4.4 min
  input_tokens 4693060
  cached_input_tokens 4541056
  output_tokens 19783
  reasoning_output_tokens 5855

operator turns
  2026-10-27T21:14:24.499Z 17.0 min, output A=64402 B=19783
  total operator wait 17.0 min
