chart hook-guards - operator wait 39.0 min, operator turns 1; A=85192, B=98634, C=unmeasured output

window 2026-11-22T14:06:17.000Z to 2026-11-22T14:45:22.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/591c1cca-fd0b-4e7f-8b55-232123d1a0fc.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 81
  average context per call 176094
  working minutes 39.0
  first turn in window 2026-11-22T14:05:52.244Z 39.0 min (opening reply was split across turns; not the whole map cost)
  input_tokens 163
  output_tokens 85192
  cache_read_input_tokens 13973142
  cache_creation_input_tokens 290302

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/cf67d3da-16de-421a-9bd7-cde267aed6c9.jsonl):
  models claude-fable-5-2
  effort high
  turns 9
  calls 57
  average context per call 166284
  working minutes 18.9
  first turn in window 2026-11-22T14:07:28.656Z 5.6 min
  input_tokens 124
  output_tokens 98634
  cache_read_input_tokens 9095565
  cache_creation_input_tokens 382504

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-22T14:05:52.244Z 39.0 min, output A=85192 B=98634
  total operator wait 39.0 min
