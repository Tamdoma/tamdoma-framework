chart workers-bindings-go-live - operator wait 5.6 min, operator turns 1; A=3324, B=8979, C=21232 output

window 2026-11-04T14:19:26.000Z to 2026-11-04T14:25:22.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 18bc70d0-f2b3-4e27-9814-97336048e14f):
  models claude-opus-5-5
  effort high
  turns 1
  calls 4
  average context per call 143954
  working minutes 5.6
  first turn in window 2026-11-04T11:55:24.105Z 5.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 14
  output_tokens 3324
  cache_read_input_tokens 561557
  cache_creation_input_tokens 14243

seat B (harness codex, sessions 01a1a6ed-ace8-7f41-80e3-726caefde4d4):
  models gpt-6.1-sol
  effort high
  turns 2
  calls 21
  average context per call 76015
  working minutes 4.8
  first turn in window 2026-11-04T14:19:27.186Z 4.1 min
  input_tokens 1596314
  cached_input_tokens 1519104
  output_tokens 8979
  reasoning_output_tokens 1487

seat C (harness claude, sessions 947bd776-c1b9-405f-8409-fd72da9df991):
  models claude-fable-5-1
  effort high
  turns 2
  calls 21
  average context per call 92137
  working minutes 5.0
  first turn in window 2026-11-04T14:19:27.417Z 4.5 min
  input_tokens 612
  output_tokens 21232
  cache_read_input_tokens 1855850
  cache_creation_input_tokens 78419

operator turns
  2026-11-04T11:55:24.105Z 5.6 min, output A=3324 B=8979 C=21232
  total operator wait 5.6 min
