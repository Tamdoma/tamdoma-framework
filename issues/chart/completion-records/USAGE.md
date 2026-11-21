chart completion-records - operator wait 35.5 min, operator turns 1; A=70899, B=19151, D=138222 output

window 2026-11-20T19:52:09.000Z to 2026-11-20T20:27:42.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bda61cba-5283-4454-81c4-f67a6a39163f.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 66
  average context per call 178887
  working minutes 35.5
  first turn in window 2026-11-20T19:51:37.850Z 35.5 min
  input_tokens 135
  output_tokens 70899
  cache_read_input_tokens 11637150
  cache_creation_input_tokens 169229

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/20/rollout-2026-11-20T20-53-39-01a1fa85-8e64-7951-9ab4-964122c74119.jsonl):
  models gpt-6.2-astra
  effort high
  turns 4
  calls 45
  average context per call 111353
  working minutes 8.6
  first turn in window 2026-11-20T19:53:39.337Z 4.2 min
  input_tokens 5010902
  cached_input_tokens 4856576
  output_tokens 19151
  reasoning_output_tokens 1861

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7b33f623-9a43-42cb-9da3-b075d498e158.jsonl):
  models claude-fable-5-2
  effort high
  turns 4
  calls 54
  average context per call 162567
  working minutes 24.4
  first turn in window 2026-11-20T19:53:40.839Z 12.9 min (opening reply was split across turns; not the whole map cost)
  input_tokens 106
  output_tokens 138222
  cache_read_input_tokens 8318910
  cache_creation_input_tokens 459577

operator turns
  2026-11-20T19:51:37.850Z 35.5 min, output A=70899 B=19151 D=138222
  total operator wait 35.5 min
