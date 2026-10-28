chart capture-load-wait - operator wait 15.5 min, operator turns 1; A=28550, B=16529, C=24000 output

window 2026-10-28T11:37:16.000Z to 2026-10-28T11:53:00.082Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 47617a36-6510-434f-b514-956442509acb):
  models claude-opus-5-5
  effort high
  turns 1
  calls 25
  average context per call 358883
  working minutes 15.5
  first turn in window 2026-10-28T11:36:54.262Z 15.5 min
  input_tokens 47
  output_tokens 28550
  cache_read_input_tokens 8915839
  cache_creation_input_tokens 56183

seat B (harness codex, sessions 01a1824d-07ad-7862-a855-2403b2a9f675):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 29
  average context per call 67927
  working minutes 10.9
  first turn in window 2026-10-28T11:39:22.089Z 5.7 min
  input_tokens 1969890
  cached_input_tokens 1903744
  output_tokens 16529
  reasoning_output_tokens 6394

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-28T11-37-32-087Z_01a1824d-14b7-7595-bcd5-9aa9769853e1.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 4
  calls 22
  average context per call 51221
  working minutes 10.1
  first turn in window 2026-10-28T11:39:22.899Z 5.7 min
  input_tokens 72910
  output_tokens 24000
  cache_read_input_tokens 1053956
  cache_creation_input_tokens 0
  reasoning_output_tokens 15756

operator turns
  2026-10-28T11:36:54.262Z 15.5 min, output A=28550 B=16529 C=24000
  total operator wait 15.5 min
