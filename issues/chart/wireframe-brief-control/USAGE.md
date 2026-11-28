chart wireframe-brief-control - operator wait 33.8 min, operator turns 6; A=131593, B=66892, D=33787, C=unmeasured output

window 2026-11-19T02:34:08.000Z to 2026-11-19T03:04:49.000Z, 2026-11-24T02:25:33.000Z to 2026-11-24T02:26:15.000Z, 2026-11-24T11:47:33.000Z to 2026-11-24T11:56:03.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ef413a54-d991-4cc2-9f7a-97303967b5e3.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/91e3361e-f64c-49df-8405-427d6aa1965f.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/407469d1-281f-460a-95f8-90722385dcf6.jsonl):
  models claude-opus-5-5
  effort high
  turns 6
  calls 163
  average context per call 154526
  working minutes 33.8
  first turn in window 2026-11-19T02:33:46.671Z 25.8 min (opening reply was split across turns; not the whole map cost)
  input_tokens 328
  output_tokens 131593
  cache_read_input_tokens 24741973
  cache_creation_input_tokens 445365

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
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3b20a6f7-a1a9-41e5-b445-59f80d67b2b2.jsonl totalCostUSD 9.7888032 (whole-session figure; can include other charts)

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
  2026-11-19T03:01:53.188Z 2.9 min, output A=15980 B=549 D=2593
  2026-11-24T02:23:45.218Z 0.7 min, output A=3742 B=0 D=0
  2026-11-24T11:47:02.663Z 2.7 min, output A=13083 B=0 D=0
  2026-11-24T11:53:44.380Z 0.1 min, output A=477 B=0 D=0
  2026-11-24T11:54:18.664Z 1.6 min, output A=8366 B=0 D=0
  total operator wait 33.8 min
