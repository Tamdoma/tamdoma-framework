chart live-site-audit - operator wait 36.2 min, operator turns 1; A=92826, B=25705, D=137863 output

window 2026-11-21T03:08:51.000Z to 2026-11-21T03:45:15.665Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/894ee517-f5ea-4f7e-bd10-87d87d8f0547.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 79
  average context per call 175620
  working minutes 36.2
  first turn in window 2026-11-21T03:08:20.531Z 36.2 min (opening reply was split across turns; not the whole map cost)
  input_tokens 163
  output_tokens 92826
  cache_read_input_tokens 13586673
  cache_creation_input_tokens 287146

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/21/rollout-2026-11-21T04-09-35-01a1fc14-ac76-7d10-84ea-2e21c34ea476.jsonl):
  models gpt-6.2-astra
  effort high
  turns 6
  calls 59
  average context per call 104417
  working minutes 11.8
  first turn in window 2026-11-21T03:09:35.909Z 3.6 min
  input_tokens 6160625
  cached_input_tokens 6016640
  output_tokens 25705
  reasoning_output_tokens 2013

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7d081048-7cf9-46eb-b160-a275eb4d4840.jsonl):
  models claude-fable-5-2
  effort high
  turns 6
  calls 56
  average context per call 166981
  working minutes 25.3
  first turn in window 2026-11-21T03:09:36.866Z 9.8 min
  input_tokens 114
  output_tokens 137863
  cache_read_input_tokens 8957270
  cache_creation_input_tokens 393568

operator turns
  2026-11-21T03:08:20.531Z 36.2 min, output A=92826 B=25705 D=137863
  total operator wait 36.2 min
