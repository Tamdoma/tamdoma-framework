chart walk-handoffs - operator wait 16.6 min, operator turns 1; A=46721, C=35589, B=unmeasured output

window 2026-12-10T19:48:05.000Z to 2026-12-10T20:05:00.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/30b01f19-e7c5-4cec-afe8-2780a7d7db73.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 30
  average context per call 226778
  working minutes 16.6
  first turn in window 2026-12-10T19:47:58.961Z 16.6 min
  input_tokens 58
  output_tokens 46721
  cache_read_input_tokens 6543586
  cache_creation_input_tokens 259703

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/dd95c5e8-384d-4d4f-8b2d-c7885c741138.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 48
  average context per call 121675
  working minutes 6.0
  first turn in window 2026-12-10T19:50:11.095Z 2.3 min
  input_tokens 97
  output_tokens 35589
  cache_read_input_tokens 5701377
  cache_creation_input_tokens 138946

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-10T19:47:58.961Z 16.6 min, output A=46721 C=35589
  total operator wait 16.6 min
