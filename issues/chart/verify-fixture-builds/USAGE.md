chart verify-fixture-builds - operator wait 39.1 min, operator turns 2; A=85791, B=134713, D=10867, C=unmeasured output

window 2026-12-05T22:14:00.000Z to 2026-12-05T22:53:38.785Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-akrogon/4dace0c5-aa4d-487d-918e-f0f17e4c4469.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 76
  average context per call 267193
  working minutes 39.1
  first turn in window 2026-12-05T22:07:30.685Z 15.0 min
  input_tokens 188
  output_tokens 85791
  cache_read_input_tokens 20043249
  cache_creation_input_tokens 263208

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c790b28d-512e-47ad-84d5-e0c65c540b13.jsonl):
  models claude-fable-5-2
  effort high
  turns 9
  calls 49
  average context per call 197504
  working minutes 23.5
  first turn in window 2026-12-05T22:13:05.992Z 2.7 min
  input_tokens 109
  output_tokens 134713
  cache_read_input_tokens 9426901
  cache_creation_input_tokens 250697

seat D (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-05T22-13-09-203Z_887730c3-486e-4969-9410-e5721c454ccd.jsonl):
  models gpt-6.2-astra
  effort high
  turns 6
  calls 37
  average context per call 54100
  working minutes 6.3
  first turn in window 2026-12-05T22:13:11.596Z 0.4 min
  input_tokens 44587
  output_tokens 10867
  cache_read_input_tokens 1957120
  cache_creation_input_tokens 0
  reasoning_output_tokens 661

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-05T22:07:30.685Z 15.0 min, output A=31033 B=56764 D=6653
  2026-12-05T22:29:34.817Z 24.1 min, output A=54758 B=77949 D=4214
  total operator wait 39.1 min
