chart satellite-batch-state - operator wait 93.8 min, operator turns 4; A=131948, B=292931, C=unmeasured output

window 2026-11-24T13:02:22.000Z to 2026-11-24T13:14:00.000Z, 2026-11-24T13:32:36.000Z to 2026-11-24T14:57:12.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fd0c9209-730c-4fe5-b4ed-95dd3d6fa531.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/20592320-c472-4266-8cf5-cea8d24cb027.jsonl):
  models claude-opus-5-5
  effort high
  turns 4
  calls 130
  average context per call 181644
  working minutes 93.8
  first turn in window 2026-11-24T13:00:42.066Z 8.6 min
  input_tokens 291
  output_tokens 131948
  cache_read_input_tokens 23184711
  cache_creation_input_tokens 428734

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3451a5ee-17a7-413c-8db5-1bfcd37a2743.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ab4425d2-052d-4638-8aae-2b1dcf8f812f.jsonl):
  models claude-fable-5-2
  effort high
  turns 18
  calls 138
  average context per call 171203
  working minutes 52.6
  first turn in window 2026-11-24T13:02:52.048Z 2.2 min
  input_tokens 295
  output_tokens 292931
  cache_read_input_tokens 22630584
  cache_creation_input_tokens 995183
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3451a5ee-17a7-413c-8db5-1bfcd37a2743.jsonl totalCostUSD 5.526409299999999 (whole-session figure; can include other charts)

seat C: usage unmeasured (unknown harness agy)
seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-24T13:00:42.066Z 8.6 min, output A=14418 B=23591
  2026-11-24T13:11:12.956Z 0.3 min, output A=1705 B=0
  2026-11-24T13:13:32.361Z 0.5 min, output A=3049 B=0
  2026-11-24T13:32:01.535Z 84.5 min, output A=115825 B=269340
  total operator wait 93.8 min
