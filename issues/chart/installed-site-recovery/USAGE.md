chart installed-site-recovery - operator wait 79.7 min, operator turns 1; A=136044, B=23234, D=52741, E=43054, C=unmeasured output

window 2026-11-18T07:49:41.000Z to 2026-11-18T09:09:23.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e73e959e-6c07-43fc-acbe-a67d0e40a416.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 128
  average context per call 183331
  working minutes 79.7
  first turn in window 2026-11-18T07:49:04.790Z 79.7 min (opening reply was split across turns; not the whole map cost)
  input_tokens 267
  output_tokens 136044
  cache_read_input_tokens 22900049
  cache_creation_input_tokens 566096

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T07-51-32-081Z_06b70d57-cf9f-4fbf-be03-9d79c0957490.jsonl):
  models gpt-6.2-astra
  effort high
  turns 4
  calls 77
  average context per call 99988
  working minutes 26.2
  first turn in window 2026-11-18T07:51:32.824Z 11.0 min
  input_tokens 225947
  output_tokens 23234
  cache_read_input_tokens 7473152
  cache_creation_input_tokens 0
  reasoning_output_tokens 1437

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0cf8e86a-a1fe-4b48-bd5d-0a1567eddaa1.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 61
  average context per call 153617
  working minutes 9.1
  first turn in window 2026-11-18T07:51:35.793Z 4.9 min
  input_tokens 121
  output_tokens 52741
  cache_read_input_tokens 9152584
  cache_creation_input_tokens 217906

seat E (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T07-51-36-042Z_32f54107-df93-4279-9d93-6497ed91ff5b.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 4
  calls 50
  average context per call 85614
  working minutes 11.9
  first turn in window 2026-11-18T07:51:36.802Z 4.6 min
  input_tokens 140624
  output_tokens 43054
  cache_read_input_tokens 4140084
  cache_creation_input_tokens 0
  reasoning_output_tokens 17986

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-18T07:49:04.790Z 79.7 min, output A=136299 B=23234 D=52741 E=43054
  total operator wait 79.7 min
