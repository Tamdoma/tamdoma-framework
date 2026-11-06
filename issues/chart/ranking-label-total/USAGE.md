chart ranking-label-total - operator wait 23.7 min, operator turns 1; A=63493, B=20635 output

window 2026-11-06T11:14:17.000Z to 2026-11-06T11:38:14.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions fe341ecc-78ca-4990-8a2b-712247091df6):
  models claude-opus-5-5
  effort high
  turns 1
  calls 55
  average context per call 134884
  working minutes 23.7
  first turn in window 2026-11-06T11:13:57.875Z 23.7 min
  input_tokens 104
  output_tokens 63493
  cache_read_input_tokens 7291939
  cache_creation_input_tokens 126574

seat B (harness codex, sessions 01a1b091-ac98-70c2-bc52-967f15abcd3a):
  models gpt-6.1-sol
  effort high
  turns 6
  calls 42
  average context per call 87630
  working minutes 11.2
  first turn in window 2026-11-06T11:15:36.743Z 1.1 min
  input_tokens 3680467
  cached_input_tokens 3521664
  output_tokens 20635
  reasoning_output_tokens 7500

operator turns
  2026-11-06T11:13:57.875Z 23.7 min, output A=63493 B=20635
  total operator wait 23.7 min
