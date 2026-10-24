chart emdash-admin-login - operator wait 39.4 min, operator turns 7; A=105692, C=71513, B=16711 output

window 2026-10-21T18:15:39.000Z to 2026-10-21T18:39:30.000Z, 2026-10-21T21:15:59.000Z to 2026-10-21T21:36:56.000Z, 2026-10-22T07:45:10.000Z to 2026-10-22T07:46:03.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions b930be3a-49f5-4bd5-9323-d61c55eaf61c + 9f0a484c-b916-4622-a1a1-a39029024753):
  models claude-opus-5-5
  effort high
  turns 7
  calls 117
  average context per call 145897
  working minutes 39.4
  first turn in window 2026-10-21T18:15:10.423Z 23.9 min (opening reply was split across turns; not the whole map cost)
  input_tokens 231
  output_tokens 105692
  cache_read_input_tokens 16790427
  cache_creation_input_tokens 279252

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-21T18-16-10-514Z_01a15fad-8812-760b-8e88-1580aadcb512.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-21T21-19-34-952Z_01a16055-7228-72f4-af6b-a3ba3447d91a.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 6
  calls 127
  average context per call 71348
  working minutes 25.8
  first turn in window 2026-10-21T18:21:37.797Z 3.1 min
  input_tokens 229487
  output_tokens 71513
  cache_read_input_tokens 8831652
  cache_creation_input_tokens 0
  reasoning_output_tokens 36984

seat B (harness codex, sessions 01a15fad-79db-79e3-b318-10da185ccced + 01a16055-61b4-75c0-8f45-a1d6140b2b4c):
  models gpt-6.1-sol
  effort medium
  turns 6
  calls 55
  average context per call 76941
  working minutes 7.3
  first turn in window 2026-10-21T18:21:37.086Z 1.9 min
  input_tokens 4231747
  cached_input_tokens 4041984
  output_tokens 16711
  reasoning_output_tokens 1539

operator turns
  2026-10-21T18:15:10.423Z 23.9 min, output A=54625 C=37522 B=12376
  2026-10-21T21:15:26.825Z 10.3 min, output A=31706 C=18193 B=2587
  2026-10-21T21:26:30.957Z 1.2 min, output A=5475 C=2853 B=1748
  2026-10-21T21:28:42.704Z 0.7 min, output A=2216 C=1943 B=0
  2026-10-21T21:29:29.798Z 0.9 min, output A=4766 C=8128 B=0
  2026-10-21T21:35:17.102Z 1.6 min, output A=6497 C=2874 B=0
  2026-10-22T07:45:00.696Z 0.9 min, output A=5431 C=0 B=0
  total operator wait 39.4 min
