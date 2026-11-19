chart satellite-build-blockers - operator wait 45.9 min, operator turns 1; A=84919, B=16489, D=55880, E=22017, C=unmeasured output

window 2026-11-18T18:38:30.000Z to 2026-11-18T19:24:31.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/52b6f742-9869-4ab5-8914-f4dc16cd9231.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 111
  average context per call 176430
  working minutes 45.9
  first turn in window 2026-11-18T18:37:46.204Z 45.9 min (opening reply was split across turns; not the whole map cost)
  input_tokens 224
  output_tokens 84919
  cache_read_input_tokens 19236239
  cache_creation_input_tokens 347278

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T18-39-29-229Z_5fdd6cb8-b097-45c3-a785-20324bc8ca8d.jsonl):
  models gpt-6.2-astra
  effort high
  turns 4
  calls 62
  average context per call 73436
  working minutes 11.1
  first turn in window 2026-11-18T18:39:31.394Z 6.3 min
  input_tokens 117346
  output_tokens 16489
  cache_read_input_tokens 4435712
  cache_creation_input_tokens 0
  reasoning_output_tokens 1100

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/10240c9c-44da-4be1-b876-28e7236874cc.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 53
  average context per call 149507
  working minutes 9.6
  first turn in window 2026-11-18T18:39:33.915Z 6.4 min
  input_tokens 106
  output_tokens 55880
  cache_read_input_tokens 7745044
  cache_creation_input_tokens 178734

seat E (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T18-39-34-158Z_d40a21d2-0d0f-486a-9fa3-7bf48e2dc6f9.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 4
  calls 32
  average context per call 38162
  working minutes 14.8
  first turn in window 2026-11-18T18:39:34.900Z 9.4 min
  input_tokens 57539
  output_tokens 22017
  cache_read_input_tokens 1163648
  cache_creation_input_tokens 0
  reasoning_output_tokens 9748

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-18T18:37:46.204Z 45.9 min, output A=84919 B=16489 D=55880 E=22017
  total operator wait 45.9 min
