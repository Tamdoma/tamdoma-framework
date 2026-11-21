chart browser-gate-cost - operator wait 55.8 min, operator turns 1; A=122164, B=26182, D=170606 output

window 2026-11-20T20:29:39.000Z to 2026-11-20T21:25:35.284Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/22ca4890-67fe-4d7d-aaa7-7bb4080bd0ec.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 110
  average context per call 176980
  working minutes 55.8
  first turn in window 2026-11-20T20:28:47.401Z 55.8 min (opening reply was split across turns; not the whole map cost)
  input_tokens 223
  output_tokens 122164
  cache_read_input_tokens 19115911
  cache_creation_input_tokens 351652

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

operator turns
  2026-11-20T20:28:47.401Z 55.8 min, output A=122164 B=26182 D=170606
  total operator wait 55.8 min
