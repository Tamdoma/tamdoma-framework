chart lean-scoreboard - operator wait 65.4 min, operator turns 13; A=145597, B=169850, C=unmeasured output

window 2026-12-03T18:48:24.000Z to 2026-12-03T20:43:38.025Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/22415a3c-a613-4c40-8ea6-0cbcc9126cc6.jsonl):
  models claude-opus-5-5
  effort high
  turns 13
  calls 122
  average context per call 238190
  working minutes 65.4
  first turn in window 2026-12-03T18:48:08.850Z 13.3 min
  input_tokens 269
  output_tokens 145597
  cache_read_input_tokens 28769197
  cache_creation_input_tokens 289743

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/79815814-256d-4fc8-b302-a12a84bb1a1b.jsonl):
  models claude-fable-5-2
  effort high
  turns 7
  calls 137
  average context per call 208722
  working minutes 31.6
  first turn in window 2026-12-03T18:50:05.638Z 13.6 min
  input_tokens 272
  output_tokens 169850
  cache_read_input_tokens 28095122
  cache_creation_input_tokens 499565

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-03T18:48:08.850Z 13.3 min, output A=20326 B=63037
  2026-12-03T19:03:33.897Z 15.0 min, output A=17509 B=16977
  2026-12-03T19:23:32.977Z 0.4 min, output A=2099 B=0
  2026-12-03T19:25:09.445Z 6.6 min, output A=14327 B=21218
  2026-12-03T19:43:08.480Z 0.2 min, output A=1269 B=0
  2026-12-03T19:43:39.899Z 3.9 min, output A=9588 B=7138
  2026-12-03T19:50:25.039Z 0.2 min, output A=1590 B=0
  2026-12-03T19:59:32.939Z 8.2 min, output A=18623 B=13522
  2026-12-03T20:11:28.076Z 0.3 min, output A=1928 B=0
  2026-12-03T20:18:01.293Z 0.4 min, output A=2005 B=0
  2026-12-03T20:22:50.205Z 0.1 min, output A=478 B=0
  2026-12-03T20:24:09.889Z 6.1 min, output A=37825 B=0
  2026-12-03T20:32:40.521Z 10.8 min, output A=18030 B=47958
  total operator wait 65.4 min
