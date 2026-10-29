chart release-hygiene - operator wait 18.3 min, operator turns 1; A=22615, B=21344, C=42378 output

window 2026-10-28T20:34:19.000Z to 2026-10-28T20:52:53.119Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 47617a36-6510-434f-b514-956442509acb):
  models claude-opus-5-5
  effort high
  turns 1
  calls 18
  average context per call 428490
  working minutes 18.3
  first turn in window 2026-10-28T20:33:56.244Z 18.3 min
  input_tokens 34
  output_tokens 22615
  cache_read_input_tokens 7663493
  cache_creation_input_tokens 49300

seat B (harness codex, sessions 01a18438-bfb0-7122-83b2-a409e6542560):
  models gpt-6.1-sol
  effort high
  turns 3
  calls 35
  average context per call 82555
  working minutes 9.9
  first turn in window 2026-10-28T20:35:56.261Z 5.6 min
  input_tokens 2889427
  cached_input_tokens 2771840
  output_tokens 21344
  reasoning_output_tokens 8024

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-28T20-34-38-180Z_01a18438-cfe4-77b5-8e25-ce4b07dc0661.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 3
  calls 60
  average context per call 91649
  working minutes 13.4
  first turn in window 2026-10-28T20:35:56.770Z 9.4 min
  input_tokens 143879
  output_tokens 42378
  cache_read_input_tokens 5355068
  cache_creation_input_tokens 0
  reasoning_output_tokens 21916

operator turns
  2026-10-28T20:33:56.244Z 18.3 min, output A=22615 B=21344 C=42378
  total operator wait 18.3 min
