chart test-proof-integrity - operator wait 46.0 min, operator turns 1; A=61091, B=13461, D=45631, E=44335, C=unmeasured output

window 2026-11-18T09:10:52.000Z to 2026-11-18T09:56:53.434Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/03adfb44-7c32-4633-b066-f11506920e3b.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 66
  average context per call 169088
  working minutes 46.0
  first turn in window 2026-11-18T09:10:14.139Z 46.0 min
  input_tokens 146
  output_tokens 61091
  cache_read_input_tokens 11000584
  cache_creation_input_tokens 159086

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T09-11-47-408Z_46f9285b-f252-4cb3-81d9-9fc8903f5ebc.jsonl):
  models gpt-6.2-astra
  effort high
  turns 3
  calls 38
  average context per call 59926
  working minutes 13.1
  first turn in window 2026-11-18T09:11:50.233Z 8.2 min
  input_tokens 88374
  output_tokens 13461
  cache_read_input_tokens 2188800
  cache_creation_input_tokens 0
  reasoning_output_tokens 1223

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/307588e9-ed2d-44a2-87c6-95d810714f78.jsonl):
  models claude-fable-5-2
  effort medium
  turns 3
  calls 30
  average context per call 118753
  working minutes 8.1
  first turn in window 2026-11-18T09:11:54.802Z 5.2 min
  input_tokens 59
  output_tokens 45631
  cache_read_input_tokens 3424614
  cache_creation_input_tokens 137911

seat E (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T09-11-55-141Z_a947be4c-71e5-455c-9e65-bf1cddc729d4.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 3
  calls 65
  average context per call 68689
  working minutes 11.9
  first turn in window 2026-11-18T09:11:56.375Z 6.1 min
  input_tokens 105725
  output_tokens 44335
  cache_read_input_tokens 4359028
  cache_creation_input_tokens 0
  reasoning_output_tokens 21876

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-18T09:10:14.139Z 46.0 min, output A=61091 B=13461 D=45631 E=44335
  total operator wait 46.0 min
