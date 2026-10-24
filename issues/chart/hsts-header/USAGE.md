chart hsts-header - operator wait 14.1 min, operator turns 1; A=36167, C=18937, B=6619 output

window 2026-10-21T12:14:50.000Z to 2026-10-21T12:29:07.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 7558c1d7-ccf5-4890-8142-caad6f16ad82):
  models claude-opus-5-5
  effort high
  turns 1
  calls 43
  average context per call 129828
  working minutes 14.1
  first turn in window 2026-10-21T12:14:35.155Z 14.1 min
  input_tokens 83
  output_tokens 36167
  cache_read_input_tokens 5471922
  cache_creation_input_tokens 110601

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-21T12-15-23-383Z_01a15e63-38f7-730f-a78f-937c41b284a1.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 3
  calls 37
  average context per call 82930
  working minutes 7.3
  first turn in window 2026-10-21T12:17:39.685Z 3.7 min
  input_tokens 123697
  output_tokens 18937
  cache_read_input_tokens 2944720
  cache_creation_input_tokens 0
  reasoning_output_tokens 7621

seat B (harness codex, sessions 01a15e63-291f-7bd3-80b4-ac3558dd9633):
  models gpt-6.1-sol
  effort medium
  turns 3
  calls 24
  average context per call 68723
  working minutes 3.8
  first turn in window 2026-10-21T12:17:38.878Z 2.3 min
  input_tokens 1649354
  cached_input_tokens 1574912
  output_tokens 6619
  reasoning_output_tokens 1261

operator turns
  2026-10-21T12:14:35.155Z 14.1 min, output A=36167 C=18937 B=6619
  total operator wait 14.1 min
