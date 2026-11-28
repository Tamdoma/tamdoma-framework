chart browser-gate-cost - operator wait 59.2 min, operator turns 2; A=141974, B=26182, D=170606 output

window 2026-11-20T20:29:39.000Z to 2026-11-20T21:26:29.000Z, 2026-11-24T18:35:16.000Z to 2026-11-24T18:37:43.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/22ca4890-67fe-4d7d-aaa7-7bb4080bd0ec.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/50b16028-269c-4f83-96f3-e316bfeb4c88.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 133
  average context per call 173385
  working minutes 59.2
  first turn in window 2026-11-20T20:28:47.401Z 56.8 min (opening reply was split across turns; not the whole map cost)
  input_tokens 266
  output_tokens 141974
  cache_read_input_tokens 22640245
  cache_creation_input_tokens 419689

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/20/rollout-2026-11-20T21-31-31-01a1faa8-39e9-73f0-a757-acca107ea949.jsonl):
  models gpt-6.2-astra
  effort high
  turns 4
  calls 55
  average context per call 127895
  working minutes 11.7
  first turn in window 2026-11-20T20:31:31.473Z 6.4 min
  input_tokens 7034227
  cached_input_tokens 6849408
  output_tokens 26182
  reasoning_output_tokens 3267

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/53e1c5ab-c78d-40ef-a68f-9fa334b6ed4b.jsonl):
  models claude-fable-5-2
  effort high
  turns 4
  calls 62
  average context per call 166992
  working minutes 29.7
  first turn in window 2026-11-20T20:31:32.739Z 17.5 min (opening reply was split across turns; not the whole map cost)
  input_tokens 125
  output_tokens 170606
  cache_read_input_tokens 9899127
  cache_creation_input_tokens 454263
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/53e1c5ab-c78d-40ef-a68f-9fa334b6ed4b.jsonl totalCostUSD 24.816787199999993 (whole-session figure; can include other charts)

operator turns
  2026-11-20T20:28:47.401Z 56.8 min, output A=127744 B=26182 D=170606
  2026-11-24T18:34:49.419Z 2.3 min, output A=14230 B=0 D=0
  total operator wait 59.2 min
