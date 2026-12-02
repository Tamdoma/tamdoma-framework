chart small-contract-fixes - operator wait 16.1 min, operator turns 1; A=71808, B=34903, C=unmeasured output

window 2026-12-01T09:13:47.000Z to 2026-12-01T09:29:53.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/a3b677bd-74cf-4965-b97e-58e614058aec.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 95
  average context per call 175669
  working minutes 16.1
  first turn in window 2026-12-01T09:13:16.657Z 16.1 min
  input_tokens 190
  output_tokens 71808
  cache_read_input_tokens 16543033
  cache_creation_input_tokens 145310

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/06cab3c9-d2be-4cac-bce3-6fdcb983a9dd.jsonl):
  models claude-fable-5-2
  effort medium
  turns 3
  calls 45
  average context per call 178521
  working minutes 6.0
  first turn in window 2026-12-01T09:14:23.077Z 2.1 min (opening reply was split across turns; not the whole map cost)
  input_tokens 92
  output_tokens 34903
  cache_read_input_tokens 7883152
  cache_creation_input_tokens 150222

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-01T09:13:16.657Z 16.1 min, output A=71808 B=34903
  total operator wait 16.1 min
