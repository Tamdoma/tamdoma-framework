chart satellite-design-repair - operator wait 16.7 min, operator turns 1; A=58754, B=36189, C=unmeasured output

window 2026-12-01T09:32:40.000Z to 2026-12-01T09:49:36.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/85728cfd-4ac2-4ba0-a048-f1e5cc7dc0ea.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 55
  average context per call 177790
  working minutes 16.7
  first turn in window 2026-12-01T09:32:14.736Z 16.7 min
  input_tokens 113
  output_tokens 58754
  cache_read_input_tokens 9628362
  cache_creation_input_tokens 149982

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/06cab3c9-d2be-4cac-bce3-6fdcb983a9dd.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 42
  average context per call 198963
  working minutes 6.4
  first turn in window 2026-12-01T09:33:23.775Z 1.8 min
  input_tokens 88
  output_tokens 36189
  cache_read_input_tokens 8257834
  cache_creation_input_tokens 98535

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-01T09:32:14.736Z 16.7 min, output A=58754 B=36189
  total operator wait 16.7 min
