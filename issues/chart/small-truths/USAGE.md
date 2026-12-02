chart small-truths - operator wait 27.6 min, operator turns 1; A=75899, C=54228, B=unmeasured output

window 2026-12-02T10:20:03.000Z to 2026-12-02T10:47:42.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/df35735d-f3fe-4e83-95e1-3b4c80897445.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 85
  average context per call 183197
  working minutes 27.6
  first turn in window 2026-12-02T10:19:35.436Z 27.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 174
  output_tokens 75899
  cache_read_input_tokens 15278544
  cache_creation_input_tokens 293003

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/86340307-2835-48e8-8bbb-0f047d196059.jsonl):
  models claude-fable-5-2
  effort medium
  turns 8
  calls 43
  average context per call 161029
  working minutes 9.7
  first turn in window 2026-12-02T10:22:32.192Z 3.2 min
  input_tokens 96
  output_tokens 54228
  cache_read_input_tokens 6716828
  cache_creation_input_tokens 207340

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-02T10:19:35.436Z 27.6 min, output A=76484 C=54228
  total operator wait 27.6 min
