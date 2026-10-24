chart pruned-child-recovery - operator wait 19.2 min, operator turns 1; A=55573, B=20222 output

window 2026-10-23T11:57:30.000Z to 2026-10-23T12:17:00.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 97d61765-b28e-4301-872a-626a31813802):
  models claude-opus-5-5
  effort high
  turns 1
  calls 60
  average context per call 144514
  working minutes 19.2
  first turn in window 2026-10-23T11:57:00.374Z 19.2 min
  input_tokens 113
  output_tokens 55573
  cache_read_input_tokens 8552536
  cache_creation_input_tokens 118192

seat B (harness codex, sessions 01a167e4-18bd-7dc3-91ad-a5ef1268980f + 01a168a0-d9b5-7e61-9cf9-88085b1e7361):
  models gpt-6.1-sol
  effort medium
  turns 5
  calls 45
  average context per call 115376
  working minutes 11.2
  input_tokens 5191914
  cached_input_tokens 5010560
  output_tokens 20222
  reasoning_output_tokens 2845

operator turns
  2026-10-23T11:57:00.374Z 19.2 min, output A=55573 B=20222
  total operator wait 19.2 min
