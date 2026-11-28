chart emdash-static-parity - operator wait 30.1 min, operator turns 3; A=105655, B=55908, C=unmeasured output

window 2026-11-28T16:52:13.000Z to 2026-11-28T17:26:23.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fba5657d-014e-40f0-b686-21f978ccab50.jsonl):
  models claude-opus-5-5
  effort high
  turns 3
  calls 99
  average context per call 175656
  working minutes 30.1
  first turn in window 2026-11-28T16:51:33.792Z 17.4 min (opening reply was split across turns; not the whole map cost)
  input_tokens 200
  output_tokens 105655
  cache_read_input_tokens 17092296
  cache_creation_input_tokens 297431

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/6d9e1179-930b-4816-a5b1-352538f04595.jsonl):
  models claude-fable-5-2
  effort medium
  turns 3
  calls 36
  average context per call 153798
  working minutes 10.0
  first turn in window 2026-11-28T16:52:56.389Z 6.1 min
  input_tokens 70
  output_tokens 55908
  cache_read_input_tokens 5318484
  cache_creation_input_tokens 218177

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-28T16:51:33.792Z 17.4 min, output A=61035 B=42119
  2026-11-28T17:11:32.554Z 9.7 min, output A=25950 B=13078
  2026-11-28T17:23:16.521Z 3.0 min, output A=18670 B=711
  total operator wait 30.1 min
