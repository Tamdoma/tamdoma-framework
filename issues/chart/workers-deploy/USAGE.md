chart workers-deploy - operator wait 35.1 min, operator turns 1; A=76240, B=19069, D=141503 output

window 2026-11-21T00:38:49.000Z to 2026-11-21T01:13:55.321Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/9eabf031-6526-4233-bed9-5e8024f265bf.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 74
  average context per call 188866
  working minutes 35.1
  first turn in window 2026-11-21T00:38:11.137Z 35.1 min
  input_tokens 154
  output_tokens 76240
  cache_read_input_tokens 13811283
  cache_creation_input_tokens 164622

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/21/rollout-2026-11-21T01-40-40-01a1fb8c-56c0-7c23-b1c6-20f656acf901.jsonl):
  models gpt-6.2-astra
  effort high
  turns 4
  calls 44
  average context per call 110992
  working minutes 8.8
  first turn in window 2026-11-21T00:40:41.151Z 5.5 min
  input_tokens 4883637
  cached_input_tokens 4732800
  output_tokens 19069
  reasoning_output_tokens 1987

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/a8b2038d-babc-45cd-97a3-204a6a1628a3.jsonl):
  models claude-fable-5-2
  effort high
  turns 4
  calls 59
  average context per call 165531
  working minutes 25.4
  first turn in window 2026-11-21T00:40:42.556Z 12.2 min (opening reply was split across turns; not the whole map cost)
  input_tokens 115
  output_tokens 141503
  cache_read_input_tokens 9338360
  cache_creation_input_tokens 427883

operator turns
  2026-11-21T00:38:11.137Z 35.1 min, output A=76240 B=19069 D=141503
  total operator wait 35.1 min
