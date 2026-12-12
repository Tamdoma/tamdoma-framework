chart satellite-visual-misses - operator wait 15.2 min, operator turns 1; A=39872, C=35094, B=unmeasured output

window 2026-12-10T19:32:05.000Z to 2026-12-10T19:47:16.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7257ea8f-816f-4d8e-99fe-5025fd4cee1f.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 26
  average context per call 222676
  working minutes 15.2
  first turn in window 2026-12-10T19:31:46.703Z 15.2 min
  input_tokens 55
  output_tokens 39872
  cache_read_input_tokens 5612457
  cache_creation_input_tokens 177075

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/394aa903-4e75-4e86-ab50-6e5ecbf55a8d.jsonl):
  models claude-fable-5-2
  effort medium
  turns 3
  calls 47
  average context per call 114664
  working minutes 6.0
  first turn in window 2026-12-10T19:34:44.568Z 2.6 min
  input_tokens 93
  output_tokens 35094
  cache_read_input_tokens 5261178
  cache_creation_input_tokens 127922

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-10T19:31:46.703Z 15.2 min, output A=41763 C=35094
  total operator wait 15.2 min
