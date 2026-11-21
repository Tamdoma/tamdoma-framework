chart extraction-lane - operator wait 55.3 min, operator turns 1; A=122305, B=52417, D=194305 output

window 2026-11-20T22:18:35.000Z to 2026-11-20T23:13:52.172Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5a2b49b7-361b-423f-bc93-c0a2d6db2b0d.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 89
  average context per call 173569
  working minutes 55.3
  first turn in window 2026-11-20T22:17:59.510Z 55.3 min (opening reply was split across turns; not the whole map cost)
  input_tokens 180
  output_tokens 122305
  cache_read_input_tokens 15087605
  cache_creation_input_tokens 359837

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/20/rollout-2026-11-20T23-19-53-01a1fb0b-6fa4-7c61-9a35-a6bf82f629a9.jsonl):
  models gpt-6.2-astra
  effort high
  turns 4
  calls 90
  average context per call 127520
  working minutes 20.8
  first turn in window 2026-11-20T22:19:53.542Z 8.4 min
  input_tokens 11476784
  cached_input_tokens 11123328
  output_tokens 52417
  reasoning_output_tokens 5839

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1d0e4e22-0e32-4dfc-a56e-6a9f169f2c6f.jsonl):
  models claude-fable-5-2
  effort high
  turns 7
  calls 118
  average context per call 170404
  working minutes 32.9
  first turn in window 2026-11-20T22:19:56.004Z 14.7 min (opening reply was split across turns; not the whole map cost)
  input_tokens 237
  output_tokens 194305
  cache_read_input_tokens 19499378
  cache_creation_input_tokens 608091

operator turns
  2026-11-20T22:17:59.510Z 55.3 min, output A=122305 B=52417 D=194305
  total operator wait 55.3 min
