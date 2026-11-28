chart satellite-fit-checks - operator wait 47.9 min, operator turns 3; A=114159, B=127680, C=unmeasured output

window 2026-11-24T14:58:20.000Z to 2026-11-24T15:46:38.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fd0c9209-730c-4fe5-b4ed-95dd3d6fa531.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f908bfb7-4476-4473-948d-0c224c33bf51.jsonl):
  models claude-opus-5-5
  effort high
  turns 3
  calls 115
  average context per call 170636
  working minutes 47.9
  input_tokens 235
  output_tokens 114159
  cache_read_input_tokens 19283296
  cache_creation_input_tokens 339612

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3451a5ee-17a7-413c-8db5-1bfcd37a2743.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4917e66b-fc9c-450d-ad77-c8af5c71eebc.jsonl):
  models claude-fable-5-2
  effort high
  turns 10
  calls 63
  average context per call 163321
  working minutes 21.6
  input_tokens 137
  output_tokens 127680
  cache_read_input_tokens 9912079
  cache_creation_input_tokens 377029

seat C: usage unmeasured (unknown harness agy)
seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-24T14:57:44.486Z 30.3 min, output A=69367 B=69416
  2026-11-24T15:28:40.475Z 0.2 min, output A=858 B=0
  2026-11-24T15:29:16.328Z 17.4 min, output A=44436 B=58264
  total operator wait 47.9 min
