chart network-spread - operator wait 8.1 min, operator turns 1; A=19362, B=7670, C=0 output

window 2026-11-03T13:23:10.000Z to 2026-11-03T13:31:15.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions a0c71fd6-26ad-40e4-9976-2238a7ecd22b):
  models claude-opus-5-5
  effort high
  turns 1
  calls 15
  average context per call 379118
  working minutes 8.1
  first turn in window 2026-11-03T12:45:26.089Z 8.1 min
  input_tokens 33
  output_tokens 19362
  cache_read_input_tokens 5658971
  cache_creation_input_tokens 27764

seat B (harness codex, sessions 01a1a174-c4b0-7c73-8fdc-901b7a6863b3 + 01a1a18f-ac7e-7611-8c3d-6a62a3c398dd + 01a1a194-1616-7771-8914-ee794d4789ac):
  models gpt-6.1-sol
  effort high
  turns 2
  calls 22
  average context per call 76452
  working minutes 3.0
  input_tokens 1681952
  cached_input_tokens 1601664
  output_tokens 7670
  reasoning_output_tokens 2771

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-03T12-49-06-196Z_01a1a174-c294-7439-94d5-da376ef7c776.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-03T13-18-29-467Z_01a1a18f-aa5b-72ff-8ca2-544d9fa4b993.jsonl):
  turns 0
  calls unavailable
  working minutes 0.0
  input_tokens 0
  output_tokens 0
  cache_read_input_tokens 0
  cache_creation_input_tokens 0
  reasoning_output_tokens 0

seat C: usage unmeasured (/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-03T13-23-18-602Z_01a1a194-13ca-71b5-9878-9c8019a2c760.jsonl: field message.usage.reasoning missing)

operator turns
  2026-11-03T12:45:26.089Z 8.1 min, output A=19362 B=7670 C=0
  total operator wait 8.1 min
