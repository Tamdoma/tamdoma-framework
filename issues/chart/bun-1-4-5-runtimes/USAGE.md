chart bun-1-4-5-runtimes - operator wait 9.4 min, operator turns 2; A=16207, B=6509 output

window 2026-11-20T11:39:52.000Z to 2026-11-20T11:58:10.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0e9b501e-7e6a-4dda-bc1c-a05691f1e8b8.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 32
  average context per call 168958
  working minutes 9.4
  first turn in window 2026-11-20T11:39:34.890Z 8.5 min (opening reply was split across turns; not the whole map cost)
  input_tokens 66
  output_tokens 16207
  cache_read_input_tokens 5249271
  cache_creation_input_tokens 157304

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bf1ec1da-c501-4a91-9de6-0902a3281aac.jsonl):
  models claude-fable-5-2
  effort medium
  turns 1
  calls 10
  average context per call 228647
  working minutes 2.7
  first turn in window 2026-11-20T11:43:42.259Z 2.7 min
  input_tokens 20
  output_tokens 6509
  cache_read_input_tokens 2259297
  cache_creation_input_tokens 27153

operator turns
  2026-11-20T11:39:34.890Z 8.5 min, output A=13909 B=6509
  2026-11-20T11:57:01.085Z 0.9 min, output A=2298 B=0
  total operator wait 9.4 min
