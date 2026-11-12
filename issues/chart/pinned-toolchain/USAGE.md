chart pinned-toolchain - operator wait 43.5 min, operator turns 1; A=101913, B=35949, C=53760, D=59638 output

window 2026-11-12T10:49:18.000Z to 2026-11-12T11:32:58.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1bac839f-9e5f-4054-9b98-e1fad6dbb5a4.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 102
  average context per call 157118
  working minutes 43.5
  first turn in window 2026-11-12T10:48:50.778Z 43.5 min (opening reply was split across turns; not the whole map cost)
  input_tokens 220
  output_tokens 101913
  cache_read_input_tokens 15737687
  cache_creation_input_tokens 288157

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/12/rollout-2026-11-12T11-50-07-01a1cf61-0f4c-7291-83ba-a6d42c6979d9.jsonl):
  models gpt-6.1-sol
  effort high
  turns 5
  calls 44
  average context per call 122388
  working minutes 14.7
  first turn in window 2026-11-12T10:50:07.212Z 4.8 min
  input_tokens 5385083
  cached_input_tokens 5201664
  output_tokens 35949
  reasoning_output_tokens 17226

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-12T10-50-07-481Z_1871a032-5edb-4ee8-8977-612838c14439.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 5
  calls 67
  average context per call 87640
  working minutes 27.3
  first turn in window 2026-11-12T10:50:08.408Z 13.4 min
  input_tokens 142862
  output_tokens 53760
  cache_read_input_tokens 5729000
  cache_creation_input_tokens 0
  reasoning_output_tokens 27921

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/8eb5cb24-d85b-4084-b61f-67f1c7de19ef.jsonl):
  models claude-fable-5-2
  effort medium
  turns 5
  calls 39
  average context per call 132114
  working minutes 11.2
  first turn in window 2026-11-12T10:50:09.251Z 3.0 min
  input_tokens 84
  output_tokens 59638
  cache_read_input_tokens 4986236
  cache_creation_input_tokens 166116

operator turns
  2026-11-12T10:48:50.778Z 43.5 min, output A=101913 B=35949 C=53760 D=59638
  total operator wait 43.5 min
