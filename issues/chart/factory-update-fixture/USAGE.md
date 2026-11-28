chart factory-update-fixture - operator wait 29.1 min, operator turns 1; A=53911, B=105589, C=unmeasured output

window 2026-11-24T16:07:24.000Z to 2026-11-24T16:36:45.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fd0c9209-730c-4fe5-b4ed-95dd3d6fa531.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0855e513-4cc4-4cc3-8d42-34a5d98425de.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 61
  average context per call 169055
  working minutes 29.1
  input_tokens 127
  output_tokens 53911
  cache_read_input_tokens 10156442
  cache_creation_input_tokens 155770

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3451a5ee-17a7-413c-8db5-1bfcd37a2743.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5a860919-4643-4bf0-bda3-5048508e4d25.jsonl):
  models claude-fable-5-2
  effort high
  turns 5
  calls 55
  average context per call 176558
  working minutes 21.1
  input_tokens 113
  output_tokens 105589
  cache_read_input_tokens 9393528
  cache_creation_input_tokens 317074

seat C: usage unmeasured (unknown harness agy)
seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-24T16:07:00.653Z 29.1 min, output A=53911 B=105589
  total operator wait 29.1 min
