chart local-verify-parsers - operator wait 20.4 min, operator turns 1; A=47281, B=24884 output

window 2026-10-27T20:33:34.000Z to 2026-10-27T20:53:56.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 951253d0-ff9b-41c3-a347-0ced87a6ea3b):
  models claude-opus-5-5
  effort high
  turns 1
  calls 37
  average context per call 145661
  working minutes 20.4
  first turn in window 2026-10-27T20:33:12.657Z 20.4 min
  input_tokens 69
  output_tokens 47281
  cache_read_input_tokens 5287168
  cache_creation_input_tokens 102203

seat B (harness codex, sessions 01a17f11-b2bf-7fa2-8543-9bc1c95aee85):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 37
  average context per call 99904
  working minutes 11.5
  first turn in window 2026-10-27T20:36:59.150Z 6.1 min
  input_tokens 3696454
  cached_input_tokens 3580160
  output_tokens 24884
  reasoning_output_tokens 11164

operator turns
  2026-10-27T20:33:12.657Z 20.4 min, output A=48446 B=24884
  total operator wait 20.4 min
