chart satellite-nav-contract - operator wait 29.5 min, operator turns 1; A=69684, C=45873, B=16816 output

window 2026-10-29T16:30:02.000Z to 2026-10-29T16:59:33.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions e63ff267-137c-40e0-a09e-cfd016dcf34c):
  models claude-opus-5-5
  effort high
  turns 1
  calls 66
  average context per call 170280
  working minutes 29.5
  first turn in window 2026-10-29T16:29:43.324Z 29.5 min
  input_tokens 126
  output_tokens 69684
  cache_read_input_tokens 11088822
  cache_creation_input_tokens 149549

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-29T16-30-16-812Z_01a1887f-74ec-7535-ae5d-724c99ee0dd9.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 6
  calls 92
  average context per call 113257
  working minutes 17.7
  first turn in window 2026-10-29T16:33:34.845Z 4.1 min
  input_tokens 165757
  output_tokens 45873
  cache_read_input_tokens 10253872
  cache_creation_input_tokens 0
  reasoning_output_tokens 25817

seat B (harness codex, sessions 01a1887f-691f-7592-9537-09ede28a3f87):
  models gpt-6.1-sol
  effort high
  turns 6
  calls 48
  average context per call 86366
  working minutes 9.2
  first turn in window 2026-10-29T16:33:34.133Z 3.0 min
  input_tokens 4145580
  cached_input_tokens 4039040
  output_tokens 16816
  reasoning_output_tokens 4812

operator turns
  2026-10-29T16:29:43.324Z 29.5 min, output A=70357 C=45873 B=16816
  total operator wait 29.5 min
