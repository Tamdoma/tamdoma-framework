chart build-gate-port - operator wait 22.9 min, operator turns 1; A=73335, B=40119, C=unmeasured output

window 2026-12-03T19:21:35.000Z to 2026-12-03T19:44:46.949Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/753281b4-0668-46de-b903-4d0be4b0f066.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 84
  average context per call 189099
  working minutes 22.9
  first turn in window 2026-12-03T19:21:27.074Z 22.9 min
  input_tokens 181
  output_tokens 73335
  cache_read_input_tokens 15674812
  cache_creation_input_tokens 209296

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0b795f72-642f-4a62-b289-0dd556755d37.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 32
  average context per call 240017
  working minutes 6.7
  first turn in window 2026-12-03T19:23:17.806Z 1.9 min
  input_tokens 68
  output_tokens 40119
  cache_read_input_tokens 7569861
  cache_creation_input_tokens 110607

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-03T19:21:27.074Z 22.9 min, output A=73335 B=40119
  total operator wait 22.9 min
