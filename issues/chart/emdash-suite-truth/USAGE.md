chart emdash-suite-truth - operator wait 88.5 min, operator turns 1; A=113104, B=57652, C=unmeasured output

window 2026-12-01T07:43:22.000Z to 2026-12-01T09:11:54.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/efb4b7f1-4537-4122-8c81-51b02bcdfe2c.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 137
  average context per call 179773
  working minutes 88.5
  first turn in window 2026-12-01T07:42:47.906Z 88.5 min (opening reply was split across turns; not the whole map cost)
  input_tokens 277
  output_tokens 113104
  cache_read_input_tokens 24241143
  cache_creation_input_tokens 387539

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/06cab3c9-d2be-4cac-bce3-6fdcb983a9dd.jsonl):
  models claude-fable-5-2
  effort medium
  turns 8
  calls 60
  average context per call 153424
  working minutes 10.7
  first turn in window 2026-12-01T07:47:35.240Z 1.7 min
  input_tokens 127
  output_tokens 57652
  cache_read_input_tokens 8970697
  cache_creation_input_tokens 234601

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-01T07:42:47.906Z 88.5 min, output A=113373 B=57652
  total operator wait 88.5 min
