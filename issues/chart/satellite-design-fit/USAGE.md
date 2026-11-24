chart satellite-design-fit - operator wait 35.5 min, operator turns 1; A=89834, B=121164, C=unmeasured output

window 2026-11-23T22:25:40.000Z to 2026-11-23T23:01:22.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/d084b3c8-e013-4057-b115-2a122c646f26.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 127
  average context per call 164225
  working minutes 35.5
  first turn in window 2026-11-23T22:25:06.003Z 35.5 min (opening reply was split across turns; not the whole map cost)
  input_tokens 257
  output_tokens 89834
  cache_read_input_tokens 20559354
  cache_creation_input_tokens 297027

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f9d683b1-9217-4c16-8578-be49f09b4a71.jsonl):
  models claude-fable-5-2
  effort high
  turns 5
  calls 84
  average context per call 171102
  working minutes 21.3
  first turn in window 2026-11-23T22:31:29.103Z 8.0 min
  input_tokens 171
  output_tokens 121164
  cache_read_input_tokens 13974093
  cache_creation_input_tokens 398322

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-23T22:25:06.003Z 35.5 min, output A=89834 B=121164
  total operator wait 35.5 min
