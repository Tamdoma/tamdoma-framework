chart satellite-page-structure - operator wait 51.4 min, operator turns 2; A=113547, C=70155, B=19504 output

window 2026-10-21T17:40:39.000Z to 2026-10-21T18:14:36.000Z, 2026-10-21T20:56:24.000Z to 2026-10-21T21:14:02.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 549d4000-6a6a-452a-83c1-dd710700864c + b0684d62-be90-4586-bfcc-be180959fb4c):
  models claude-opus-5-5
  effort high
  turns 2
  calls 105
  average context per call 144828
  working minutes 51.4
  first turn in window 2026-10-21T17:40:23.764Z 34.0 min (opening reply was split across turns; not the whole map cost)
  input_tokens 200
  output_tokens 113547
  cache_read_input_tokens 14853707
  cache_creation_input_tokens 352983

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-21T17-41-06-817Z_01a15f8d-6e80-76c0-9bd0-7014ef24c6b9.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-21T21-02-16-850Z_01a16045-9b12-77f6-89df-147a75a2f69d.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 6
  calls 146
  average context per call 101329
  working minutes 26.6
  first turn in window 2026-10-21T17:48:44.142Z 6.5 min
  input_tokens 318713
  output_tokens 70155
  cache_read_input_tokens 14475316
  cache_creation_input_tokens 0
  reasoning_output_tokens 31982

seat B (harness codex, sessions 01a15f8d-6051-7652-b1c1-611ae3754c4a + 01a16045-8bdc-7bb0-a3ec-5ba4a1ce99c9):
  models gpt-6.1-sol
  effort medium
  turns 6
  calls 56
  average context per call 81765
  working minutes 9.4
  first turn in window 2026-10-21T17:48:43.430Z 2.4 min
  input_tokens 4578813
  cached_input_tokens 4152448
  output_tokens 19504
  reasoning_output_tokens 3440

operator turns
  2026-10-21T17:40:23.764Z 34.0 min, output A=58033 C=43009 B=14020
  2026-10-21T20:56:18.508Z 17.4 min, output A=57201 C=27146 B=5484
  total operator wait 51.4 min
