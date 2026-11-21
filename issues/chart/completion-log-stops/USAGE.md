chart completion-log-stops - operator wait 25.6 min, operator turns 2; A=93191, B=40944, C=unmeasured output

window 2026-11-19T14:25:06.000Z to 2026-11-19T14:48:50.000Z, 2026-11-20T08:31:47.000Z to 2026-11-20T08:33:47.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/492d8df4-a48f-45a3-a0c5-32cab9462d82.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/2aa2de48-3c0e-48f8-be0f-9b20d948aaf5.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 105
  average context per call 154424
  working minutes 25.6
  first turn in window 2026-11-19T14:24:36.531Z 23.7 min (opening reply was split across turns; not the whole map cost)
  input_tokens 203
  output_tokens 93191
  cache_read_input_tokens 15897700
  cache_creation_input_tokens 316608

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/8ce01464-0296-4dd6-91cb-578cb6207e54.jsonl):
  models claude-fable-5-2
  effort medium
  turns 3
  calls 46
  average context per call 135876
  working minutes 7.0
  first turn in window 2026-11-19T14:25:53.722Z 4.2 min
  input_tokens 92
  output_tokens 40944
  cache_read_input_tokens 6073745
  cache_creation_input_tokens 176453
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/8ce01464-0296-4dd6-91cb-578cb6207e54.jsonl totalCostUSD 5.724833900000001 (whole-session figure; can include other charts)

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-19T14:24:36.531Z 23.7 min, output A=85472 B=40944
  2026-11-20T08:30:30.405Z 1.8 min, output A=8497 B=0
  total operator wait 25.6 min
