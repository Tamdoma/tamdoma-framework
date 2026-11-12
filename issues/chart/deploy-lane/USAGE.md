chart deploy-lane - operator wait 39.9 min, operator turns 1; A=102513, B=31568, C=38165, D=55417 output

window 2026-11-12T16:30:22.000Z to 2026-11-12T17:10:25.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/d8227b1d-9e23-4eb9-ba62-267183a716d8.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 114
  average context per call 162460
  working minutes 39.9
  first turn in window 2026-11-12T16:30:10.401Z 39.9 min (opening reply was split across turns; not the whole map cost)
  input_tokens 237
  output_tokens 102513
  cache_read_input_tokens 18212309
  cache_creation_input_tokens 307905

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/12/rollout-2026-11-12T17-31-36-01a1d099-b251-74a1-82cb-1ecb0e109d14.jsonl):
  models gpt-6.1-sol
  effort high
  turns 5
  calls 55
  average context per call 144974
  working minutes 16.0
  first turn in window 2026-11-12T16:31:36.268Z 6.1 min
  input_tokens 7973544
  cached_input_tokens 7789056
  output_tokens 31568
  reasoning_output_tokens 11057

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-12T16-31-36-736Z_b50ddd4c-9c47-40a7-9217-4b36aa3e3355.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 5
  calls 51
  average context per call 68822
  working minutes 11.4
  first turn in window 2026-11-12T16:31:40.826Z 3.6 min
  input_tokens 112499
  output_tokens 38165
  cache_read_input_tokens 3397404
  cache_creation_input_tokens 0
  reasoning_output_tokens 21273

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7d65a517-28d0-4899-9bf3-70c691fc15cd.jsonl):
  models claude-fable-5-2
  effort medium
  turns 6
  calls 41
  average context per call 145192
  working minutes 11.0
  first turn in window 2026-11-12T16:31:42.176Z 3.4 min
  input_tokens 85
  output_tokens 55417
  cache_read_input_tokens 5767146
  cache_creation_input_tokens 185653

operator turns
  2026-11-12T16:30:10.401Z 39.9 min, output A=102513 B=31568 C=38165 D=55417
  total operator wait 39.9 min
