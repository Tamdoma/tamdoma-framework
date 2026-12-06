chart verify-input-cache - operator wait 2.0 min, operator turns 1; A=10996, B=1477, D=1266, C=unmeasured output

window 2026-12-05T22:12:00.000Z to 2026-12-05T22:14:00.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-akrogon/4dace0c5-aa4d-487d-918e-f0f17e4c4469.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 15
  average context per call 199025
  working minutes 2.0
  first turn in window 2026-12-05T22:07:30.685Z 2.0 min
  input_tokens 34
  output_tokens 10996
  cache_read_input_tokens 2970565
  cache_creation_input_tokens 14781

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c790b28d-512e-47ad-84d5-e0c65c540b13.jsonl):
  models claude-fable-5-2
  effort high
  turns 1
  calls 3
  average context per call 60693
  working minutes 0.9
  first turn in window 2026-12-05T22:13:05.992Z 0.9 min
  input_tokens 6
  output_tokens 1477
  cache_read_input_tokens 137115
  cache_creation_input_tokens 44959

seat D (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-05T22-13-09-203Z_887730c3-486e-4969-9410-e5721c454ccd.jsonl):
  models gpt-6.2-astra
  effort high
  turns 1
  calls 7
  average context per call 23072
  working minutes 0.8
  first turn in window 2026-12-05T22:13:11.596Z 0.8 min
  input_tokens 30557
  output_tokens 1266
  cache_read_input_tokens 130944
  cache_creation_input_tokens 0
  reasoning_output_tokens 36

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-05T22:07:30.685Z 2.0 min, output A=10996 B=1477 D=1266
  total operator wait 2.0 min
