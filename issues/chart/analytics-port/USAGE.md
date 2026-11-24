chart analytics-port - operator wait 37.6 min, operator turns 1; A=101390, B=126286, C=unmeasured output

window 2026-11-22T14:46:59.000Z to 2026-11-22T15:24:38.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ee429c2d-8c50-4445-b5e7-3b1e31d30c30.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 82
  average context per call 168606
  working minutes 37.6
  first turn in window 2026-11-22T14:46:18.445Z 37.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 170
  output_tokens 101390
  cache_read_input_tokens 13567067
  cache_creation_input_tokens 258433

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b0ce9797-d056-4b73-88ed-328467624bb3.jsonl):
  models claude-fable-5-2
  effort high
  turns 5
  calls 64
  average context per call 162128
  working minutes 23.0
  first turn in window 2026-11-22T14:48:18.149Z 9.2 min
  input_tokens 131
  output_tokens 126286
  cache_read_input_tokens 10015284
  cache_creation_input_tokens 360784

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-22T14:46:18.445Z 37.6 min, output A=101390 B=126286
  total operator wait 37.6 min
