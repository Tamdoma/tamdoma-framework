chart held-files - operator wait 42.9 min, operator turns 1; A=62938, B=14804, D=40831, E=29540, C=unmeasured output

window 2026-11-18T20:07:04.000Z to 2026-11-18T20:50:12.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/42b9da38-f0e8-4e1f-98ca-afee92601cc1.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 77
  average context per call 184215
  working minutes 42.9
  first turn in window 2026-11-18T20:06:38.509Z 42.9 min
  input_tokens 172
  output_tokens 62938
  cache_read_input_tokens 13994075
  cache_creation_input_tokens 190281

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T20-09-09-343Z_a153a1b3-4844-49cb-a669-c39ca2004e8b.jsonl):
  models gpt-6.2-astra
  effort high
  turns 4
  calls 44
  average context per call 69058
  working minutes 8.6
  first turn in window 2026-11-18T20:09:10.163Z 4.8 min
  input_tokens 107848
  output_tokens 14804
  cache_read_input_tokens 2930688
  cache_creation_input_tokens 0
  reasoning_output_tokens 1258

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/116ffc93-5412-4e61-b7fb-df6a37d85873.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 43
  average context per call 129328
  working minutes 7.3
  first turn in window 2026-11-18T20:09:14.274Z 4.3 min
  input_tokens 88
  output_tokens 40831
  cache_read_input_tokens 5402515
  cache_creation_input_tokens 158500

seat E (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T20-09-14-512Z_2e902054-465c-4648-ba87-91b6c01ec8c8.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 4
  calls 62
  average context per call 92496
  working minutes 10.1
  first turn in window 2026-11-18T20:09:15.263Z 4.3 min
  input_tokens 130382
  output_tokens 29540
  cache_read_input_tokens 5604376
  cache_creation_input_tokens 0
  reasoning_output_tokens 11329

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-18T20:06:38.509Z 42.9 min, output A=62938 B=14804 D=40831 E=29540
  total operator wait 42.9 min
