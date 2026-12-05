chart satellite-edge-check - operator wait 20.9 min, operator turns 1; A=50950, B=29182, C=unmeasured output

window 2026-12-03T21:01:50.000Z to 2026-12-03T21:22:58.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4bc56ce6-b0e2-410f-bced-2c871b104cdd.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 68
  average context per call 166642
  working minutes 20.9
  first turn in window 2026-12-03T21:01:24.470Z 20.9 min
  input_tokens 141
  output_tokens 50950
  cache_read_input_tokens 11207439
  cache_creation_input_tokens 124094

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c3a910bc-7a2e-4223-a11e-780dbfcecc39.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 31
  average context per call 101965
  working minutes 5.2
  first turn in window 2026-12-03T21:04:48.437Z 2.7 min
  input_tokens 67
  output_tokens 29182
  cache_read_input_tokens 3018844
  cache_creation_input_tokens 142002

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-03T21:01:24.470Z 20.9 min, output A=50950 B=29182
  total operator wait 20.9 min
