chart satellite-scrim-rule - operator wait 11.5 min, operator turns 1; A=27504, B=2714, C=15990 output

window 2026-10-24T13:24:50.000Z to 2026-10-24T13:36:19.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions e4bd5eb8-0619-4926-80e1-6f4bff7df709 + 93f69d58-5370-492d-9f6f-8a231b928220):
  models claude-opus-5-5
  effort high
  turns 1
  calls 43
  average context per call 125487
  working minutes 11.5
  input_tokens 81
  output_tokens 27504
  cache_read_input_tokens 5287728
  cache_creation_input_tokens 108114

seat B (harness codex, sessions 01a16d97-bab3-78f1-9cac-9b7e4dce58d6 + 01a16daa-a510-7931-b4dd-f4a7faa86931 + 01a16e16-27bc-7b80-87cf-f1d1ec323178):
  models gpt-6.1-sol
  effort medium
  turns 1
  calls 9
  average context per call 42149
  working minutes 1.3
  input_tokens 379337
  cached_input_tokens 324736
  output_tokens 2714
  reasoning_output_tokens 400

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-24T11-07-06-185Z_01a16d97-c849-7641-b938-e7dfda628ccd.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-24T11-27-46-280Z_01a16daa-b468-775a-8352-2c669f0b38bb.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-24T13-25-11-843Z_01a16e16-3622-70e8-a25d-d1d276eeb0ef.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 1
  calls 26
  average context per call 46011
  working minutes 4.5
  input_tokens 72994
  output_tokens 15990
  cache_read_input_tokens 1123284
  cache_creation_input_tokens 0
  reasoning_output_tokens 9352

operator turns
  2026-10-24T13:24:42.562Z 11.5 min, output A=27504 B=2714 C=15990
  total operator wait 11.5 min
