chart state-field-bugs - operator wait 28.9 min, operator turns 2; A=63989, B=24239, D=65948, E=73733, C=unmeasured output

window 2026-11-17T22:17:16.000Z to 2026-11-17T23:37:03.000Z, 2026-11-25T17:22:55.000Z to 2026-11-25T17:53:37.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/507385e6-8b65-4fcb-96f5-0e0b8d3d5ce2.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls unavailable
  working minutes 28.9
  first turn in window 2026-11-25T17:22:30.763Z 15.1 min
  input_tokens 137
  output_tokens 63989
  cache_read_input_tokens 12040508
  cache_creation_input_tokens 171175

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-17T22-18-25-875Z_9e60b8c1-d18c-4814-85ee-9631ffc84583.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-17T22-36-59-138Z_3b359258-6365-4345-b526-149ea0587ab6.jsonl):
  models gpt-6.2-astra
  effort high
  turns 9
  calls 111
  average context per call 80556
  working minutes 22.1
  first turn in window 2026-11-17T22:18:26.693Z 1.9 min
  input_tokens 273515
  output_tokens 24239
  cache_read_input_tokens 8668160
  cache_creation_input_tokens 0
  reasoning_output_tokens 1925

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4bf8486e-a63a-4920-99cc-b6c7fa79f370.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ccfd03a4-d5a8-4444-a86c-400cd7948a44.jsonl):
  models claude-fable-5-2
  effort medium
  turns 9
  calls 78
  average context per call 126898
  working minutes 11.3
  first turn in window 2026-11-17T22:18:34.822Z 1.0 min
  input_tokens 160
  output_tokens 65948
  cache_read_input_tokens 9606362
  cache_creation_input_tokens 291484
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4bf8486e-a63a-4920-99cc-b6c7fa79f370.jsonl totalCostUSD 2.7049619 (whole-session figure; can include other charts)

seat E (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-17T22-18-35-089Z_0f538bc6-b468-41b3-9b58-6a3029f3212f.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-17T22-37-03-773Z_348fc7b5-9ced-413c-92d7-0fd0b514d585.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 9
  calls 110
  average context per call 98907
  working minutes 21.0
  first turn in window 2026-11-17T22:18:35.963Z 1.7 min
  input_tokens 236854
  output_tokens 73733
  cache_read_input_tokens 10642916
  cache_creation_input_tokens 0
  reasoning_output_tokens 38532

seat A: usage unmeasured (/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/76fb24f0-60a7-4d6b-aa53-3b3e4f3ab81d.jsonl: field effort missing)
seat C: usage unmeasured (unknown harness agy)
seat C: usage unmeasured (unknown harness agy)
seat C: usage unmeasured (/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-25T17-24-19-667Z_db4cfef4-5c74-4b58-92ed-130d6a5c29a9.jsonl: field message.usage.reasoning missing)

operator turns
  2026-11-25T17:22:30.763Z 15.1 min, output A=25464 B=0 D=0 E=0
  2026-11-25T17:39:44.229Z 13.8 min, output A=38525 B=0 D=0 E=0
  total operator wait 28.9 min
