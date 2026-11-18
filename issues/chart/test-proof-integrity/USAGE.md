chart test-proof-integrity - operator wait 71.3 min, operator turns 1; A=122585, B=18755, D=62608, E=61123, C=unmeasured output

window 2026-11-18T09:10:52.000Z to 2026-11-18T10:22:08.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/03adfb44-7c32-4633-b066-f11506920e3b.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 116
  average context per call 163087
  working minutes 71.3
  first turn in window 2026-11-18T09:10:14.139Z 71.3 min (opening reply was split across turns; not the whole map cost)
  input_tokens 247
  output_tokens 122585
  cache_read_input_tokens 18590210
  cache_creation_input_tokens 327644

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T09-11-47-408Z_46f9285b-f252-4cb3-81d9-9fc8903f5ebc.jsonl):
  models gpt-6.2-astra
  effort high
  turns 4
  calls 54
  average context per call 72833
  working minutes 17.0
  first turn in window 2026-11-18T09:11:50.233Z 8.2 min
  input_tokens 125255
  output_tokens 18755
  cache_read_input_tokens 3807744
  cache_creation_input_tokens 0
  reasoning_output_tokens 1721

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/307588e9-ed2d-44a2-87c6-95d810714f78.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 37
  average context per call 133033
  working minutes 10.8
  first turn in window 2026-11-18T09:11:54.802Z 5.2 min
  input_tokens 71
  output_tokens 62608
  cache_read_input_tokens 4731540
  cache_creation_input_tokens 190624

seat E (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T09-11-55-141Z_a947be4c-71e5-455c-9e65-bf1cddc729d4.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 4
  calls 85
  average context per call 84211
  working minutes 27.3
  first turn in window 2026-11-18T09:11:56.375Z 6.1 min
  input_tokens 146895
  output_tokens 61123
  cache_read_input_tokens 7011076
  cache_creation_input_tokens 0
  reasoning_output_tokens 31484

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-18T09:10:14.139Z 71.3 min, output A=123358 B=18755 D=62608 E=61123
  total operator wait 71.3 min
