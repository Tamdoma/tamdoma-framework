chart wireframe-brief-control - operator wait 27.9 min, operator turns 2; A=102440, B=66892, D=33787, C=unmeasured output

window 2026-11-19T02:34:08.000Z to 2026-11-19T03:04:00.820Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ef413a54-d991-4cc2-9f7a-97303967b5e3.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 106
  average context per call 168213
  working minutes 27.9
  first turn in window 2026-11-19T02:33:46.671Z 25.8 min (opening reply was split across turns; not the whole map cost)
  input_tokens 217
  output_tokens 102440
  cache_read_input_tokens 17466133
  cache_creation_input_tokens 364194

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3b20a6f7-a1a9-41e5-b445-59f80d67b2b2.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 32
  average context per call 181844
  working minutes 12.2
  first turn in window 2026-11-19T02:35:43.966Z 8.1 min
  input_tokens 65
  output_tokens 66892
  cache_read_input_tokens 5594077
  cache_creation_input_tokens 224855

seat D (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-19T02-35-47-022Z_92b54d4d-6f3e-43a3-8cde-4e5e67db3361.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 4
  calls 33
  average context per call 110813
  working minutes 16.3
  first turn in window 2026-11-19T02:35:47.958Z 11.1 min
  input_tokens 140947
  output_tokens 33787
  cache_read_input_tokens 3515892
  cache_creation_input_tokens 0
  reasoning_output_tokens 17673

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-19T02:33:46.671Z 25.8 min, output A=90809 B=66343 D=31194
  2026-11-19T03:01:53.188Z 2.0 min, output A=11631 B=549 D=2593
  total operator wait 27.9 min
