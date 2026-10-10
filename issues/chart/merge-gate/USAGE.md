chart merge-gate - operator wait 32.8 min, operator turns 7; A=104436, B=107352, C=333568 output

window 2026-10-10T06:46:48.000Z to 2026-10-10T12:37:26.792Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions dec5b539-0862-43c9-9541-1d91de24cb20):
  models claude-opus-5-5
  effort medium
  turns 7
  assistant messages 118
  working minutes 32.8
  first turn in window 2026-10-10T07:37:31.740Z 0.3 min
  input_tokens 236
  output_tokens 104436
  cache_read_input_tokens 14924415
  cache_creation_input_tokens 357314
  session dec5b539-0862-43c9-9541-1d91de24cb20 totalCostUSD 8.142879400000002 (whole-session figure; can include other charts)

seat B (harness codex, sessions 01a11bfb-95cd-77b0-8e58-e94fb28e383c + 01a12490-2041-7dc1-9f01-cf94bb25bd36):
  models gpt-6.1-sol
  effort medium
  turns 23
  working minutes 68.6
  input_tokens 23036189
  cached_input_tokens 22323072
  output_tokens 107352
  reasoning_output_tokens 26137
  total_tokens 23143541

seat C (harness claude, sessions 9a69cfdb-ea1e-4b82-8024-78de4341d326):
  models claude-fable-5-1
  effort high
  turns 23
  assistant messages 170
  working minutes 114.1
  first turn in window 2026-10-10T06:47:51.019Z 12.2 min
  input_tokens 4514
  output_tokens 333568
  cache_read_input_tokens 22296372
  cache_creation_input_tokens 1068897

operator turns
  2026-10-10T07:37:31.740Z 0.3 min, output A=1799 B=0 C=0
  2026-10-10T07:40:29.019Z 12.4 min, output A=18808 B=17661 C=34717
  2026-10-10T07:53:27.589Z 1.0 min, output A=5523 B=0 C=0
  2026-10-10T07:54:28.044Z 3.3 min, output A=8827 B=0 C=0
  2026-10-10T07:59:41.116Z 3.8 min, output A=23592 B=0 C=0
  2026-10-10T08:03:56.337Z 0.2 min, output A=1005 B=0 C=0
  2026-10-10T08:04:41.292Z 11.8 min, output A=23223 B=70507 C=241370
  total operator wait 32.8 min
