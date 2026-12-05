chart walk-exits - operator wait 36.6 min, operator turns 2; A=90856, B=77449, C=unmeasured output

window 2026-12-03T09:15:10.000Z to 2026-12-03T09:54:08.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ffda7613-f3c7-42ad-8c87-90019e177ee6.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 95
  average context per call 242262
  working minutes 36.6
  first turn in window 2026-12-03T09:14:59.377Z 12.2 min
  input_tokens 203
  output_tokens 90856
  cache_read_input_tokens 22784332
  cache_creation_input_tokens 230366

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/daf2a04e-4570-4334-b819-062cd6004c69.jsonl):
  models claude-fable-5-2
  effort medium
  turns 8
  calls 71
  average context per call 187195
  working minutes 13.7
  first turn in window 2026-12-03T09:16:40.760Z 1.2 min
  input_tokens 148
  output_tokens 77449
  cache_read_input_tokens 13010377
  cache_creation_input_tokens 280336

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-03T09:14:59.377Z 12.2 min, output A=33129 B=30378
  2026-12-03T09:29:31.936Z 24.4 min, output A=57727 B=47071
  total operator wait 36.6 min
