chart one-home-per-fact - operator wait 55.1 min, operator turns 9; A=164787, B=139733, C=16503 output

window 2026-11-22T11:46:48.000Z to 2026-11-22T12:32:30.000Z, 2026-11-25T10:45:31.000Z to 2026-11-25T13:59:27.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ab88cd97-b145-4b30-975a-365512cbd207.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/09dce896-eec7-4b49-8679-f8e6fda59e98.jsonl):
  models claude-opus-5-5
  effort high
  turns 8
  calls 196
  average context per call 164747
  working minutes 55.1
  first turn in window 2026-11-22T11:46:27.207Z 29.9 min (opening reply was split across turns; not the whole map cost)
  input_tokens 390
  output_tokens 164787
  cache_read_input_tokens 31708566
  cache_creation_input_tokens 581516

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/a9d8e3dd-12b1-4b3c-9e3b-d0e7e14e2e5d.jsonl):
  models claude-fable-5-2
  effort high
  turns 9
  calls unavailable
  working minutes 26.3
  first turn in window 2026-11-22T11:47:59.148Z 2.4 min
  input_tokens 125
  output_tokens 139733
  cache_read_input_tokens 9217841
  cache_creation_input_tokens 386087
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/a9d8e3dd-12b1-4b3c-9e3b-d0e7e14e2e5d.jsonl totalCostUSD 34.55402209999998 (whole-session figure; can include other charts)

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-25T13-47-32-619Z_cd2af210-b441-4ae8-a879-e6d99b526722.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 1
  calls unavailable
  working minutes 4.5
  first turn in window 2026-11-25T13:47:33.590Z 4.5 min
  input_tokens 80552
  output_tokens 16503
  cache_read_input_tokens 1609064
  cache_creation_input_tokens 0
  reasoning_output_tokens 8037

seat B: usage unmeasured (unknown harness agy)
seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-22T11:46:27.207Z 29.9 min, output A=75077 B=89189 C=0
  2026-11-22T12:16:41.111Z 0.3 min, output A=1092 B=14965 C=0
  2026-11-22T12:19:32.989Z 0.5 min, output A=2188 B=34034 C=0
  2026-11-22T12:28:08.384Z 0.1 min, output A=161 B=523 C=0
  2026-11-22T12:28:11.630Z 4.3 min, output A=24404 B=1022 C=0
  2026-11-25T10:45:05.424Z 1.2 min, output A=5108 B=0 C=0
  2026-11-25T10:46:42.258Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 C=0
  2026-11-25T13:38:48.179Z 0.2 min, output A=834 B=0 C=0
  2026-11-25T13:40:29.899Z 18.7 min, output A=57293 B=0 C=16503
  total operator wait 55.1 min
