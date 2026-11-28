chart framework-small-fixes - operator wait 20.4 min, operator turns 1; A=79580, B=51039, C=unmeasured output

window 2026-11-28T19:13:09.000Z to 2026-11-28T19:33:41.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ae921c00-786e-48c2-91f0-fd22576c3994.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 78
  average context per call 169053
  working minutes 20.4
  first turn in window 2026-11-28T19:12:31.548Z 20.4 min (opening reply was split across turns; not the whole map cost)
  input_tokens 155
  output_tokens 79580
  cache_read_input_tokens 12927862
  cache_creation_input_tokens 258080

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ce736b11-07d6-44f8-8a90-36637e75b183.jsonl):
  models claude-fable-5-2
  effort medium
  turns 3
  calls 32
  average context per call 145324
  working minutes 8.9
  first turn in window 2026-11-28T19:13:56.044Z 6.3 min
  input_tokens 62
  output_tokens 51039
  cache_read_input_tokens 4464091
  cache_creation_input_tokens 186208

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-28T19:12:31.548Z 20.4 min, output A=79580 B=51039
  total operator wait 20.4 min
