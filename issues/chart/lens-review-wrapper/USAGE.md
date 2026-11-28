chart lens-review-wrapper - operator wait 16.5 min, operator turns 1; A=56609, B=33103, C=unmeasured output

window 2026-11-28T18:54:45.000Z to 2026-11-28T19:11:20.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/a9fa7d73-5f2a-4627-bdc5-d320adb6686e.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 57
  average context per call 177432
  working minutes 16.5
  first turn in window 2026-11-28T18:54:13.645Z 16.5 min
  input_tokens 118
  output_tokens 56609
  cache_read_input_tokens 9970168
  cache_creation_input_tokens 143320

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5bbdebe8-3a84-4b0f-9273-da5af1430b36.jsonl):
  models claude-fable-5-2
  effort medium
  turns 3
  calls 29
  average context per call 123904
  working minutes 5.7
  first turn in window 2026-11-28T18:55:49.808Z 3.6 min
  input_tokens 59
  output_tokens 33103
  cache_read_input_tokens 3448534
  cache_creation_input_tokens 144627

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-28T18:54:13.645Z 16.5 min, output A=56609 B=33103
  total operator wait 16.5 min
