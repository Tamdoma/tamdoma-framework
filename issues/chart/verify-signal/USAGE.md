chart verify-signal - operator wait 44.3 min, operator turns 1; A=70501, C=72125, B=unmeasured output

window 2026-12-10T17:23:41.000Z to 2026-12-10T18:07:56.827Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/6f282891-06d8-4c8c-8b01-5bd3a190af3f.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 39
  average context per call 265813
  working minutes 44.3
  first turn in window 2026-12-10T17:20:33.822Z 44.3 min (opening reply was split across turns; not the whole map cost)
  input_tokens 85
  output_tokens 70501
  cache_read_input_tokens 10000387
  cache_creation_input_tokens 366236

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3b935510-d1ab-42c5-b116-f5b6d8a92139.jsonl):
  models claude-fable-5-2
  effort medium
  turns 6
  calls 42
  average context per call 200709
  working minutes 12.3
  first turn in window 2026-12-10T17:23:59.733Z 3.7 min
  input_tokens 90
  output_tokens 72125
  cache_read_input_tokens 8155877
  cache_creation_input_tokens 273827

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-10T17:20:33.822Z 44.3 min, output A=70501 C=72125
  total operator wait 44.3 min
