chart local-capture-inputs - operator wait 5.5 min, operator turns 1; A=31023, B=16108 output

window 2026-11-20T12:04:31.000Z to 2026-11-20T12:10:02.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0e9b501e-7e6a-4dda-bc1c-a05691f1e8b8.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 14
  average context per call 168488
  working minutes 5.5
  first turn in window 2026-11-20T11:57:01.085Z 5.5 min (opening reply was split across turns; not the whole map cost)
  input_tokens 29
  output_tokens 31023
  cache_read_input_tokens 2235861
  cache_creation_input_tokens 122936

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bf1ec1da-c501-4a91-9de6-0902a3281aac.jsonl):
  models claude-fable-5-2
  effort medium
  turns 1
  calls 15
  average context per call 184804
  working minutes 2.9
  first turn in window 2026-11-20T12:04:47.014Z 2.9 min (opening reply was split across turns; not the whole map cost)
  input_tokens 32
  output_tokens 16108
  cache_read_input_tokens 2657457
  cache_creation_input_tokens 114575

operator turns
  2026-11-20T11:57:01.085Z 5.5 min, output A=31880 B=16108
  total operator wait 5.5 min
