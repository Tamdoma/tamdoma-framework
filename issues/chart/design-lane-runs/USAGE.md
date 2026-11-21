chart design-lane-runs - operator wait 37.6 min, operator turns 1; A=119946, B=68405, C=unmeasured output

window 2026-11-19T13:10:38.000Z to 2026-11-19T13:48:16.130Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c9971871-f9dc-47c4-bc19-10c72da8d210.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 151
  average context per call 181244
  working minutes 37.6
  first turn in window 2026-11-19T13:04:57.905Z 37.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 298
  output_tokens 119946
  cache_read_input_tokens 27043554
  cache_creation_input_tokens 323927

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/644eaffb-cf0a-4afc-a104-f49e998c4483.jsonl):
  models claude-fable-5-2
  effort medium
  turns 8
  calls 64
  average context per call 169195
  working minutes 11.4
  first turn in window 2026-11-19T13:11:02.336Z 1.0 min
  input_tokens 136
  output_tokens 68405
  cache_read_input_tokens 10578174
  cache_creation_input_tokens 250139

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-19T13:04:57.905Z 37.6 min, output A=119946 B=68405
  total operator wait 37.6 min
