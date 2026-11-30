chart capture-sw-settle - operator wait 45.7 min, operator turns 1; A=76039, B=94791, C=unmeasured output

window 2026-11-29T16:15:05.000Z to 2026-11-29T17:00:47.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ae921c00-786e-48c2-91f0-fd22576c3994.jsonl):
  models claude-opus-5-5
  effort medium
  turns 1
  calls 102
  average context per call 185807
  working minutes 45.7
  first turn in window 2026-11-29T16:14:37.727Z 45.7 min (opening reply was split across turns; not the whole map cost)
  input_tokens 222
  output_tokens 76039
  cache_read_input_tokens 18640314
  cache_creation_input_tokens 311824

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/20851369-9df2-4ce0-8b0f-9009fb2c653f.jsonl):
  models claude-fable-5-2
  effort medium
  turns 8
  calls 66
  average context per call 166577
  working minutes 19.3
  first turn in window 2026-11-29T16:17:32.127Z 1.4 min
  input_tokens 141
  output_tokens 94791
  cache_read_input_tokens 10737129
  cache_creation_input_tokens 256843

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-29T16:14:37.727Z 45.7 min, output A=76487 B=94791
  total operator wait 45.7 min
