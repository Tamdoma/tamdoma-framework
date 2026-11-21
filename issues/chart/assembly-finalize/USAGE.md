chart assembly-finalize - operator wait 49.2 min, operator turns 1; A=125115, B=47650, D=170749 output

window 2026-11-20T21:27:40.000Z to 2026-11-20T22:16:51.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/909f9fb2-9775-4f46-9075-14bfb74dd5e7.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 122
  average context per call 184524
  working minutes 49.2
  first turn in window 2026-11-20T21:27:10.598Z 49.2 min (opening reply was split across turns; not the whole map cost)
  input_tokens 238
  output_tokens 125115
  cache_read_input_tokens 22127593
  cache_creation_input_tokens 384059

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/20/rollout-2026-11-20T22-29-33-01a1fadd-5d7c-7052-8a84-be41b6996dfd.jsonl):
  models gpt-6.2-astra
  effort high
  turns 4
  calls 79
  average context per call 154753
  working minutes 19.8
  first turn in window 2026-11-20T21:29:34.082Z 9.9 min
  input_tokens 12225475
  cached_input_tokens 11974656
  output_tokens 47650
  reasoning_output_tokens 7379

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c2c114f4-1c4b-4938-8114-4683ecf452f0.jsonl):
  models claude-fable-5-2
  effort high
  turns 5
  calls 103
  average context per call 173519
  working minutes 29.8
  first turn in window 2026-11-20T21:29:35.382Z 15.4 min (opening reply was split across turns; not the whole map cost)
  input_tokens 207
  output_tokens 170749
  cache_read_input_tokens 17266076
  cache_creation_input_tokens 606179

operator turns
  2026-11-20T21:27:10.598Z 49.2 min, output A=125115 B=47650 D=170749
  total operator wait 49.2 min
