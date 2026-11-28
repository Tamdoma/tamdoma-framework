chart satellite-repair-loop - operator wait 34.5 min, operator turns 1; A=110039, B=67475, C=unmeasured output

window 2026-11-28T17:27:56.000Z to 2026-11-28T18:02:39.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/8bee6fc8-175e-41ca-b744-8aeecc2533c4.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 116
  average context per call 179160
  working minutes 34.5
  first turn in window 2026-11-28T17:27:41.336Z 34.5 min (opening reply was split across turns; not the whole map cost)
  input_tokens 232
  output_tokens 110039
  cache_read_input_tokens 20399900
  cache_creation_input_tokens 382429

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1f485a7a-7e60-4c88-9d81-3e00c682e6d1.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 61
  average context per call 167837
  working minutes 12.1
  first turn in window 2026-11-28T17:29:07.050Z 7.8 min
  input_tokens 118
  output_tokens 67475
  cache_read_input_tokens 10002725
  cache_creation_input_tokens 235224

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-28T17:27:41.336Z 34.5 min, output A=110039 B=67475
  total operator wait 34.5 min
