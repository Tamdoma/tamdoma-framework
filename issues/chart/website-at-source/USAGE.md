chart website-at-source - operator wait 75.6 min, operator turns 1; A=132978, B=255765, C=unmeasured output

window 2026-11-23T21:08:54.000Z to 2026-11-23T22:24:29.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e2129c24-628c-4add-8d9b-312c2a48ddb5.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 148
  average context per call 188539
  working minutes 75.6
  first turn in window 2026-11-23T21:08:11.077Z 75.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 303
  output_tokens 132978
  cache_read_input_tokens 27505119
  cache_creation_input_tokens 398376

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f9d683b1-9217-4c16-8578-be49f09b4a71.jsonl):
  models claude-fable-5-2
  effort high
  turns 16
  calls 126
  average context per call 174856
  working minutes 43.8
  first turn in window 2026-11-23T21:13:47.954Z 1.5 min
  input_tokens 271
  output_tokens 255765
  cache_read_input_tokens 21291978
  cache_creation_input_tokens 739593

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-23T21:08:11.077Z 75.6 min, output A=132978 B=255765
  total operator wait 75.6 min
