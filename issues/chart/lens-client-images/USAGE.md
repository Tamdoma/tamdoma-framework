chart lens-client-images - operator wait 16.5 min, operator turns 1; A=56220, C=24492, B=unmeasured output

window 2026-12-12T01:41:00.000Z to 2026-12-12T01:57:36.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e6558fbe-6ff4-4907-a781-b426f0dc235b.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ebeba600-8eee-4b81-94d3-12fc2894fa45.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 80
  average context per call 158392
  working minutes 16.5
  input_tokens 165
  output_tokens 56220
  cache_read_input_tokens 12513145
  cache_creation_input_tokens 158074

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b6cfbb5e-13e5-4900-9e97-26ebd80b2e56.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 31
  average context per call 89098
  working minutes 4.9
  first turn in window 2026-12-12T01:44:52.826Z 1.5 min
  input_tokens 67
  output_tokens 24492
  cache_read_input_tokens 2667315
  cache_creation_input_tokens 94663

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-12T01:40:49.137Z 16.5 min, output A=56220 C=24492
  total operator wait 16.5 min
