chart photo-verdict - operator wait 44.8 min, operator turns 2; A=112221, B=29721, C=74487, D=64844 output

window 2026-11-12T12:18:41.000Z to 2026-11-12T12:47:49.000Z, 2026-11-12T21:38:16.000Z to 2026-11-12T21:54:06.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b044355e-7871-47d1-9479-dfdbda6b5292.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5bdbcdf4-275b-4b58-9782-bff7ea8e0233.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 114
  average context per call 160029
  working minutes 44.8
  first turn in window 2026-11-12T12:18:25.660Z 29.1 min
  input_tokens 236
  output_tokens 112221
  cache_read_input_tokens 17917977
  cache_creation_input_tokens 325085

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/12/rollout-2026-11-12T13-21-27-01a1cfb4-aeea-7341-ba55-e5277bee02b7.jsonl + /home/ivan/.codex/sessions/2026/11/12/rollout-2026-11-12T22-45-05-01a1d1b8-b343-7fa2-b64d-8937fd192e6b.jsonl):
  models gpt-6.1-sol
  effort high
  turns 7
  calls 59
  average context per call 86680
  working minutes 15.9
  first turn in window 2026-11-12T12:21:27.656Z 5.8 min
  input_tokens 5114127
  cached_input_tokens 4932352
  output_tokens 29721
  reasoning_output_tokens 12267

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-12T12-21-28-093Z_a52360ea-1881-4d90-a368-8ac8038b2388.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-12T21-45-05-488Z_1ba63acd-3cba-40bf-856e-f5d01581db05.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 7
  calls 93
  average context per call 76684
  working minutes 23.4
  first turn in window 2026-11-12T12:21:29.147Z 5.4 min
  input_tokens 233046
  output_tokens 74487
  cache_read_input_tokens 6898596
  cache_creation_input_tokens 0
  reasoning_output_tokens 47156

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/eae838e2-7da9-42e2-bdcf-0105656b4afa.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/8ee86e8f-f9f4-4cd3-a463-9e2bbef121a4.jsonl):
  models claude-fable-5-2
  effort medium
  turns 8
  calls 53
  average context per call 115953
  working minutes 12.2
  first turn in window 2026-11-12T12:21:30.447Z 1.1 min
  input_tokens 112
  output_tokens 64844
  cache_read_input_tokens 5865167
  cache_creation_input_tokens 280219
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/eae838e2-7da9-42e2-bdcf-0105656b4afa.jsonl totalCostUSD 6.093752600000003 (whole-session figure; can include other charts)

operator turns
  2026-11-12T12:18:25.660Z 29.1 min, output A=65456 B=23271 C=53582 D=41030
  2026-11-12T21:37:55.386Z 15.7 min, output A=47955 B=6450 C=20905 D=23814
  total operator wait 44.8 min
