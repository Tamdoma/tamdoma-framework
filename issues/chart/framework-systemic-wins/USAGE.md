chart framework-systemic-wins - operator wait 20.3 min, operator turns 8; A=101226 output

window 2026-11-09T19:29:00.000Z to 2026-11-10T07:40:00.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/159a9c4b-b372-42f1-9df4-e90d18b2d137.jsonl):
  models claude-fable-5-2
  effort high, xhigh
  turns 8
  calls 40
  average context per call 168916
  working minutes 20.3
  first turn in window 2026-11-09T19:31:05.465Z 7.5 min
  input_tokens 95
  output_tokens 101226
  cache_read_input_tokens 6412730
  cache_creation_input_tokens 343808

operator turns
  2026-11-09T19:31:05.465Z 7.5 min, output A=35300
  2026-11-09T19:38:34.234Z 0.3 min, output A=516
  2026-11-09T19:38:51.352Z 0.9 min, output A=589
  2026-11-09T19:39:42.702Z 0.6 min, output A=1015
  2026-11-09T19:40:20.444Z 0.1 min, output A=133
  2026-11-09T19:42:45.453Z 5.1 min, output A=27005
  2026-11-10T07:29:58.723Z 1.2 min, output A=7017
  2026-11-10T07:34:26.516Z 4.7 min, output A=29651
  total operator wait 20.3 min
