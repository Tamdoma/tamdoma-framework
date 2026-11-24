chart merge-suite-truth - operator wait 0.0 min, operator turns 0; B=245792, A=unmeasured, C=unmeasured output

window 2026-11-23T17:27:47.000Z to 2026-11-23T18:06:43.000Z, 2026-11-23T18:17:37.000Z to 2026-11-23T18:20:48.000Z, 2026-11-23T18:27:48.000Z to 2026-11-23T19:09:58.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/471d1873-3b57-47bb-85d5-87a36c2bccd7.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/028a8117-ef1a-4978-845f-99517161e0a3.jsonl):
  models claude-fable-5-2
  effort high
  turns 16
  calls 168
  average context per call 158050
  working minutes 43.6
  first turn in window 2026-11-23T17:34:18.588Z 3.0 min
  input_tokens 349
  output_tokens 245792
  cache_read_input_tokens 25874880
  cache_creation_input_tokens 677154
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/471d1873-3b57-47bb-85d5-87a36c2bccd7.jsonl totalCostUSD 26.9925762 (whole-session figure; can include other charts)

seat A: usage unmeasured (/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c18e0a59-1a3f-437f-9fdc-57c6e10f62ed.jsonl: field effort missing)
seat C: usage unmeasured (unknown harness agy)
seat C: usage unmeasured (unknown harness agy)

operator turns
  total operator wait 0.0 min
