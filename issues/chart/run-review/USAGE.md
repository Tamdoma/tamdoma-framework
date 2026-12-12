chart run-review - operator wait 15.2 min, operator turns 2; A=38193, C=29994, B=unmeasured output

window 2026-12-11T16:13:46.000Z to 2026-12-11T16:32:20.787Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e6558fbe-6ff4-4907-a781-b426f0dc235b.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 17
  average context per call 227191
  working minutes 15.2
  first turn in window 2026-12-11T16:12:38.987Z 6.9 min
  input_tokens 43
  output_tokens 38193
  cache_read_input_tokens 3761340
  cache_creation_input_tokens 100856

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/89abdf7c-6840-4448-97ed-894f99304ec8.jsonl):
  models claude-fable-5-2
  effort medium
  turns 5
  calls 29
  average context per call 112779
  working minutes 5.2
  first turn in window 2026-12-11T16:13:50.925Z 1.3 min
  input_tokens 63
  output_tokens 29994
  cache_read_input_tokens 3121961
  cache_creation_input_tokens 148577

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-11T16:12:38.987Z 6.9 min, output A=13707 C=11053
  2026-12-11T16:23:49.542Z 8.4 min, output A=24486 C=18941
  total operator wait 15.2 min
