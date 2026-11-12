chart writer-checker-rule-source - operator wait 188.1 min, operator turns 11; A=381687, B=193773 output

window 2026-11-10T14:49:53.000Z to 2026-11-11T12:33:50.200Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/6e4e833c-9a93-4791-a195-0acdf7e5cd9d.jsonl):
  models claude-fable-5-2
  effort high
  turns 11
  calls 201
  average context per call 188702
  working minutes 188.1
  first turn in window 2026-11-10T14:49:24.285Z 28.8 min
  input_tokens 404
  output_tokens 381687
  cache_read_input_tokens 36674843
  cache_creation_input_tokens 1253875

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/10/rollout-2026-11-10T15-51-06-01a1c5f0-faae-77d3-be6e-6114ca063998.jsonl):
  models gpt-6.1-sol
  effort high
  turns 13
  calls 172
  average context per call 235183
  working minutes 109.2
  first turn in window 2026-11-10T14:51:06.953Z 17.3 min
  input_tokens 40451402
  cached_input_tokens 39257344
  output_tokens 193773
  reasoning_output_tokens 92658

operator turns
  2026-11-10T14:49:24.285Z 28.8 min, output A=48630 B=44296
  2026-11-10T15:35:26.352Z 0.4 min, output A=1819 B=0
  2026-11-10T15:36:24.704Z 25.0 min, output A=48231 B=19084
  2026-11-11T09:17:29.462Z 0.5 min, output A=2769 B=0
  2026-11-11T09:33:06.974Z 24.4 min, output A=31749 B=30589
  2026-11-11T10:08:49.732Z 0.3 min, output A=1708 B=0
  2026-11-11T10:10:12.207Z 16.8 min, output A=24647 B=19574
  2026-11-11T10:27:49.048Z 0.3 min, output A=1399 B=0
  2026-11-11T10:28:32.412Z 37.8 min, output A=62896 B=43626
  2026-11-11T11:39:59.488Z 0.3 min, output A=1317 B=0
  2026-11-11T11:40:21.625Z 53.5 min, output A=156522 B=36604
  total operator wait 188.1 min
