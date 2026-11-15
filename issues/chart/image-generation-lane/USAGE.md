chart image-generation-lane - operator wait 16.4 min, operator turns 2; A=33435, B=24854, C=14139, D=10663 output

window 2026-11-09T09:36:41.000Z to 2026-11-09T09:53:02.000Z, 2026-11-13T12:14:55.000Z to 2026-11-13T14:16:00.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/606770df-f6bf-4cdc-aada-cb429a537cfb.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls unavailable
  working minutes 16.4
  first turn in window 2026-11-09T09:36:29.736Z 16.4 min
  input_tokens 76
  output_tokens 33435
  cache_read_input_tokens 4588466
  cache_creation_input_tokens 106383

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/09/rollout-2026-11-09T10-38-07-01a1bfac-13c0-76f1-bcdf-504682b56a65.jsonl + /home/ivan/.codex/sessions/2026/11/13/rollout-2026-11-13T13-21-28-01a1d4db-10cc-7291-924c-da3e4b63380b.jsonl):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 46
  average context per call 86953
  working minutes 13.4
  first turn in window 2026-11-09T09:38:08.064Z 7.4 min
  input_tokens 3999850
  cached_input_tokens 3815936
  output_tokens 24854
  reasoning_output_tokens 7012

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-13T12-21-30-560Z_37a660a7-4ab5-4e2c-9583-1a8c841f4301.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 1
  calls 22
  average context per call 39542
  working minutes 3.9
  first turn in window 2026-11-13T12:21:32.884Z 3.9 min
  input_tokens 64297
  output_tokens 14139
  cache_read_input_tokens 805636
  cache_creation_input_tokens 0
  reasoning_output_tokens 7110

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/a3e431a5-f768-42ee-a3f5-3b3a16ffcd26.jsonl):
  models claude-fable-5-2
  effort medium
  turns 1
  calls 7
  average context per call 82779
  working minutes 1.9
  first turn in window 2026-11-13T12:21:34.411Z 1.9 min
  input_tokens 13
  output_tokens 10663
  cache_read_input_tokens 497787
  cache_creation_input_tokens 81652

seat A: usage unmeasured (/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/84839503-9bed-4043-a402-caa8d4454841.jsonl: field effort missing)

operator turns
  2026-11-09T09:36:29.736Z 16.4 min, output A=33435 B=20031 C=0 D=0
  2026-11-09T13:02:35.515Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=4823 C=14139 D=10663
  total operator wait 16.4 min
