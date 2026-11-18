chart built-output-gates - operator wait 87.0 min, operator turns 1; A=141390, B=23299, D=58100, E=49181, C=unmeasured output

window 2026-11-18T06:18:53.000Z to 2026-11-18T07:46:02.007Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/90a34b50-e34e-481a-9c16-c97ed8b6709e.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 138
  average context per call 183124
  working minutes 87.0
  first turn in window 2026-11-18T06:18:04.191Z 87.0 min (opening reply was split across turns; not the whole map cost)
  input_tokens 272
  output_tokens 141390
  cache_read_input_tokens 24894187
  cache_creation_input_tokens 376679

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T06-20-18-365Z_7317eed7-4189-42f2-a6da-79e9a5211f16.jsonl):
  models gpt-6.2-astra
  effort high
  turns 6
  calls 79
  average context per call 102116
  working minutes 21.7
  first turn in window 2026-11-18T06:20:20.475Z 8.4 min
  input_tokens 160717
  output_tokens 23299
  cache_read_input_tokens 7906432
  cache_creation_input_tokens 0
  reasoning_output_tokens 1897

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/32a89ffe-9061-419b-a723-d7f1705e9674.jsonl):
  models claude-fable-5-2
  effort medium
  turns 6
  calls 60
  average context per call 171744
  working minutes 10.1
  first turn in window 2026-11-18T06:20:24.551Z 4.3 min
  input_tokens 124
  output_tokens 58100
  cache_read_input_tokens 10079722
  cache_creation_input_tokens 224768

seat E (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T06-20-24-783Z_b6364e6c-b44a-490a-87c0-1cb5ab4b0943.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 6
  calls 76
  average context per call 93491
  working minutes 17.1
  first turn in window 2026-11-18T06:20:25.422Z 5.2 min
  input_tokens 155164
  output_tokens 49181
  cache_read_input_tokens 6950140
  cache_creation_input_tokens 0
  reasoning_output_tokens 21063

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-18T06:18:04.191Z 87.0 min, output A=141390 B=23299 D=58100 E=49181
  total operator wait 87.0 min
