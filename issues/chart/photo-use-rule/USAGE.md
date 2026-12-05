chart photo-use-rule - operator wait 20.2 min, operator turns 1; A=70143, B=31379, C=unmeasured output

window 2026-12-03T10:42:04.000Z to 2026-12-03T11:02:23.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/78c6785d-437e-46ea-9769-8e52f87abb25.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 85
  average context per call 216673
  working minutes 20.2
  first turn in window 2026-12-03T10:41:40.393Z 20.2 min
  input_tokens 167
  output_tokens 70143
  cache_read_input_tokens 18225264
  cache_creation_input_tokens 191776

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/d8f3a19b-7113-4b10-a8e3-b9689157ccaf.jsonl):
  models claude-fable-5-2
  effort medium
  turns 7
  calls 31
  average context per call 115570
  working minutes 5.7
  first turn in window 2026-12-03T10:45:17.709Z 2.4 min
  input_tokens 70
  output_tokens 31379
  cache_read_input_tokens 3448635
  cache_creation_input_tokens 133974

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-03T10:41:40.393Z 20.2 min, output A=70143 B=31379
  total operator wait 20.2 min
