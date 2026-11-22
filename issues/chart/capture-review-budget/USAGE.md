chart capture-review-budget - operator wait 3.2 min, operator turns 2; A=6075 output

window 2026-11-21T23:33:02.000Z to 2026-11-21T23:53:06.938Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/894ee517-f5ea-4f7e-bd10-87d87d8f0547.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 14
  average context per call 176741
  working minutes 3.2
  first turn in window 2026-11-21T23:31:48.669Z 2.4 min
  input_tokens 33
  output_tokens 6075
  cache_read_input_tokens 2454557
  cache_creation_input_tokens 19787

operator turns
  2026-11-21T23:31:48.669Z 2.4 min, output A=3886
  2026-11-21T23:52:21.545Z 0.7 min, output A=2189
  total operator wait 3.2 min
