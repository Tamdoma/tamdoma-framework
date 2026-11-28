chart emdash-launch-fleet - operator wait 27.9 min, operator turns 1; A=88377, B=55147, C=unmeasured output

window 2026-11-28T16:22:31.000Z to 2026-11-28T16:50:32.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/9582ac43-bdc8-4502-b3da-8cd75cb0e406.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 114
  average context per call 170393
  working minutes 27.9
  first turn in window 2026-11-28T16:21:57.251Z 27.9 min (opening reply was split across turns; not the whole map cost)
  input_tokens 230
  output_tokens 88377
  cache_read_input_tokens 19098482
  cache_creation_input_tokens 326038

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/96297713-8014-42c2-ac46-f5063ae736c0.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 58
  average context per call 156595
  working minutes 9.7
  first turn in window 2026-11-28T16:23:26.037Z 5.3 min
  input_tokens 116
  output_tokens 55147
  cache_read_input_tokens 8876543
  cache_creation_input_tokens 205830

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-28T16:21:57.251Z 27.9 min, output A=88377 B=55147
  total operator wait 27.9 min
