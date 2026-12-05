chart research-isolation - operator wait 31.7 min, operator turns 1; A=70775, B=53411, C=unmeasured output

window 2026-12-03T19:45:45.000Z to 2026-12-03T20:17:28.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/70c0cb8f-37de-4701-bb70-55fb5a5e05ec.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 76
  average context per call 184093
  working minutes 31.7
  first turn in window 2026-12-03T19:45:21.194Z 31.7 min
  input_tokens 164
  output_tokens 70775
  cache_read_input_tokens 13812066
  cache_creation_input_tokens 178824

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ef8c5dd0-b9ea-4e8c-9a8a-7eb4d441e7d6.jsonl):
  models claude-fable-5-2
  effort medium
  turns 7
  calls 55
  average context per call 132857
  working minutes 9.3
  first turn in window 2026-12-03T19:47:49.408Z 2.1 min
  input_tokens 117
  output_tokens 53411
  cache_read_input_tokens 7140554
  cache_creation_input_tokens 166462

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-03T19:45:21.194Z 31.7 min, output A=71694 B=53411
  total operator wait 31.7 min
