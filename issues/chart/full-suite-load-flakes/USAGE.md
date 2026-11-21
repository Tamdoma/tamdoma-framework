chart full-suite-load-flakes - operator wait 28.9 min, operator turns 1; A=69988, B=46835, C=unmeasured output

window 2026-11-19T17:18:26.000Z to 2026-11-19T17:47:30.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/495f32ca-bc17-472f-8b5e-936f233eacf5.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 73
  average context per call 159247
  working minutes 28.9
  first turn in window 2026-11-19T17:18:15.206Z 28.9 min
  input_tokens 152
  output_tokens 69988
  cache_read_input_tokens 11456681
  cache_creation_input_tokens 168166

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/2217252d-d902-47f3-a791-4b3f12373790.jsonl):
  models claude-fable-5-2
  effort medium
  turns 5
  calls 59
  average context per call 128447
  working minutes 8.7
  first turn in window 2026-11-19T17:19:18.439Z 4.8 min
  input_tokens 116
  output_tokens 46835
  cache_read_input_tokens 7413177
  cache_creation_input_tokens 165100

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-19T17:18:15.206Z 28.9 min, output A=69988 B=46835
  total operator wait 28.9 min
