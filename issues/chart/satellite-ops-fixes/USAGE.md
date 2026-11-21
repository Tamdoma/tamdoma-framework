chart satellite-ops-fixes - operator wait 27.0 min, operator turns 2; A=81829, B=48135, C=unmeasured output

window 2026-11-19T14:49:43.000Z to 2026-11-19T15:14:18.000Z, 2026-11-20T08:34:47.000Z to 2026-11-20T08:37:11.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/25b294bb-3bae-4a73-bd1b-eb92c5af5b00.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c2f9bde7-e995-4d32-9c6c-380bc2b687da.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 97
  average context per call 150339
  working minutes 27.0
  first turn in window 2026-11-19T14:49:16.336Z 24.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 194
  output_tokens 81829
  cache_read_input_tokens 14262288
  cache_creation_input_tokens 320383

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/515874da-0f19-4eb7-8039-9c4af4f4aa34.jsonl):
  models claude-fable-5-2
  effort medium
  turns 6
  calls 33
  average context per call 150962
  working minutes 8.4
  first turn in window 2026-11-19T14:50:39.052Z 2.5 min
  input_tokens 68
  output_tokens 48135
  cache_read_input_tokens 4784034
  cache_creation_input_tokens 197644
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/515874da-0f19-4eb7-8039-9c4af4f4aa34.jsonl totalCostUSD 9.876540400000001 (whole-session figure; can include other charts)

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-19T14:49:16.336Z 24.6 min, output A=72596 B=48135
  2026-11-20T08:34:17.209Z 2.4 min, output A=9911 B=0
  total operator wait 27.0 min
