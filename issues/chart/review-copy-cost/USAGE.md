chart review-copy-cost - operator wait 36.3 min, operator turns 2; A=110761, B=65233, C=unmeasured output

window 2026-11-19T13:49:42.000Z to 2026-11-19T14:24:19.000Z, 2026-11-20T08:13:18.000Z to 2026-11-20T08:14:59.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f7dec3d7-bcb3-4d24-97c5-b177902da457.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/495f32ca-bc17-472f-8b5e-936f233eacf5.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 102
  average context per call 144311
  working minutes 36.3
  first turn in window 2026-11-19T13:49:21.139Z 34.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 204
  output_tokens 110761
  cache_read_input_tokens 14414526
  cache_creation_input_tokens 305015

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/22ed5f55-f66d-4e4f-a887-5c823017b6ec.jsonl):
  models claude-fable-5-2
  effort medium
  turns 5
  calls 58
  average context per call 177866
  working minutes 11.5
  first turn in window 2026-11-19T13:50:55.797Z 6.7 min
  input_tokens 115
  output_tokens 65233
  cache_read_input_tokens 10090467
  cache_creation_input_tokens 225644
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/22ed5f55-f66d-4e4f-a887-5c823017b6ec.jsonl totalCostUSD 9.718719199999999 (whole-session figure; can include other charts)

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-19T13:49:21.139Z 34.6 min, output A=104642 B=65233
  2026-11-20T08:12:14.885Z 1.7 min, output A=6690 B=0
  total operator wait 36.3 min
