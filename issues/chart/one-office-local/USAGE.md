chart one-office-local - operator wait 23.7 min, operator turns 1; A=61186, C=71490, B=unmeasured output

window 2026-12-10T18:09:07.000Z to 2026-12-10T18:32:49.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/486b01ee-7895-429d-b45c-e63aa47b0ac6.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 31
  average context per call 261345
  working minutes 23.7
  first turn in window 2026-12-10T18:08:43.863Z 23.7 min (opening reply was split across turns; not the whole map cost)
  input_tokens 60
  output_tokens 61186
  cache_read_input_tokens 7697376
  cache_creation_input_tokens 404248

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/845e03ef-8536-45f4-a3c6-368aa672c921.jsonl):
  models claude-fable-5-2
  effort medium
  turns 3
  calls 42
  average context per call 158748
  working minutes 13.2
  first turn in window 2026-12-10T18:12:22.920Z 9.3 min
  input_tokens 85
  output_tokens 71490
  cache_read_input_tokens 6472178
  cache_creation_input_tokens 195138

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-10T18:08:43.863Z 23.7 min, output A=61186 C=71490
  total operator wait 23.7 min
