chart worker-stop-truth - operator wait 28.3 min, operator turns 1; A=80196, B=41679, C=unmeasured output

window 2026-12-03T20:18:51.000Z to 2026-12-03T20:47:13.264Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/cb891f37-190f-4113-82a9-9eaf6265c5d9.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 76
  average context per call 188633
  working minutes 28.3
  first turn in window 2026-12-03T20:18:10.626Z 28.3 min
  input_tokens 159
  output_tokens 80196
  cache_read_input_tokens 14180321
  cache_creation_input_tokens 155613

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5cee4841-a034-4f06-8217-7bbc2a0cb13a.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 38
  average context per call 127417
  working minutes 7.4
  first turn in window 2026-12-03T20:21:49.925Z 2.4 min
  input_tokens 73
  output_tokens 41679
  cache_read_input_tokens 4694919
  cache_creation_input_tokens 146872

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-03T20:18:10.626Z 28.3 min, output A=80196 B=41679
  total operator wait 28.3 min
