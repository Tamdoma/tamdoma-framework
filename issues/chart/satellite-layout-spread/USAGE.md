chart satellite-layout-spread - operator wait 18.3 min, operator turns 1; A=53812, C=32012, B=10234 output

window 2026-10-21T10:35:24.000Z to 2026-10-21T10:53:55.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 461fb850-6876-4f2d-9b3c-56f9a070e003):
  models claude-opus-5-5
  effort high
  turns 1
  calls 38
  average context per call 157488
  working minutes 18.3
  first turn in window 2026-10-21T10:35:02.823Z 18.3 min
  input_tokens 71
  output_tokens 53812
  cache_read_input_tokens 5872917
  cache_creation_input_tokens 111567

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-21T10-35-35-962Z_01a15e07-dc9a-70c1-a7c8-328f3cbadd90.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 3
  calls 31
  average context per call 67685
  working minutes 9.2
  first turn in window 2026-10-21T10:36:45.232Z 5.0 min
  input_tokens 110257
  output_tokens 32012
  cache_read_input_tokens 1987992
  cache_creation_input_tokens 0
  reasoning_output_tokens 18467

seat B (harness codex, sessions 01a15e07-cc4e-7201-b248-bcd00072f108):
  models gpt-6.1-sol
  effort medium
  turns 3
  calls 22
  average context per call 61485
  working minutes 5.2
  first turn in window 2026-10-21T10:36:44.323Z 3.1 min
  input_tokens 1352674
  cached_input_tokens 1273600
  output_tokens 10234
  reasoning_output_tokens 1896

operator turns
  2026-10-21T10:35:02.823Z 18.3 min, output A=53812 C=32012 B=10234
  total operator wait 18.3 min
