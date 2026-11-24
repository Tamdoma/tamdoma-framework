chart one-home-per-fact - operator wait 33.7 min, operator turns 5; A=96620, B=139733, C=unmeasured output

window 2026-11-22T11:46:48.000Z to 2026-11-22T12:31:16.625Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ab88cd97-b145-4b30-975a-365512cbd207.jsonl):
  models claude-opus-5-5
  effort high
  turns 5
  calls 95
  average context per call 162531
  working minutes 33.7
  first turn in window 2026-11-22T11:46:27.207Z 29.9 min (opening reply was split across turns; not the whole map cost)
  input_tokens 194
  output_tokens 96620
  cache_read_input_tokens 15133100
  cache_creation_input_tokens 307192

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/a9d8e3dd-12b1-4b3c-9e3b-d0e7e14e2e5d.jsonl):
  models claude-fable-5-2
  effort high
  turns 9
  calls 57
  average context per call 168492
  working minutes 26.3
  first turn in window 2026-11-22T11:47:59.148Z 2.4 min
  input_tokens 125
  output_tokens 139733
  cache_read_input_tokens 9217841
  cache_creation_input_tokens 386087

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-22T11:46:27.207Z 29.9 min, output A=75077 B=89189
  2026-11-22T12:16:41.111Z 0.3 min, output A=1092 B=14965
  2026-11-22T12:19:32.989Z 0.5 min, output A=2188 B=34034
  2026-11-22T12:28:08.384Z 0.1 min, output A=161 B=523
  2026-11-22T12:28:11.630Z 3.0 min, output A=18102 B=1022
  total operator wait 33.7 min
