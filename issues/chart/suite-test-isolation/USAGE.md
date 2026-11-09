chart suite-test-isolation - operator wait 35.9 min, operator turns 1; A=74075, B=40412 output

window 2026-11-08T17:33:58.000Z to 2026-11-08T18:09:59.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5982b798-2feb-4f10-a9a8-463a5d5f6886.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 90
  average context per call 153720
  working minutes 35.9
  first turn in window 2026-11-08T17:33:27.736Z 35.9 min
  input_tokens 175
  output_tokens 74075
  cache_read_input_tokens 13683151
  cache_creation_input_tokens 151451

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/08/rollout-2026-11-08T18-34-48-01a1bc3a-2244-7f73-af75-4a7f16743bc5.jsonl):
  models gpt-6.1-sol
  effort high
  turns 6
  calls 82
  average context per call 107839
  working minutes 20.2
  first turn in window 2026-11-08T17:34:49.083Z 9.2 min
  input_tokens 8842801
  cached_input_tokens 8582272
  output_tokens 40412
  reasoning_output_tokens 19983

operator turns
  2026-11-08T17:33:27.736Z 35.9 min, output A=74075 B=40412
  total operator wait 35.9 min
