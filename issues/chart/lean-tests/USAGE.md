chart lean-tests - operator wait 89.6 min, operator turns 48; A=275811, B=427140, C=unmeasured, D=unmeasured output

window 2026-12-03T20:44:42.000Z to 2026-12-04T13:22:34.424Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0fac1fdf-458f-4216-85f3-d8dc816ce9bf.jsonl):
  models claude-opus-5-5
  effort high
  turns 47
  calls 288
  average context per call 201699
  working minutes 89.6
  first turn in window 2026-12-03T20:44:18.433Z 4.6 min
  input_tokens 663
  output_tokens 275811
  cache_read_input_tokens 57277435
  cache_creation_input_tokens 811347

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/90152f1e-112a-44f1-98eb-76dcd113c6d9.jsonl):
  models claude-fable-5-2
  effort high
  turns 15
  calls 196
  average context per call 199308
  working minutes 75.2
  first turn in window 2026-12-03T20:49:37.910Z 4.4 min
  input_tokens 399
  output_tokens 427140
  cache_read_input_tokens 37909817
  cache_creation_input_tokens 1154195

seat C: usage unmeasured (unknown harness agy)
seat D: usage unmeasured (/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-04T12-14-15-389Z_d312187a-a3eb-47d1-83e0-0a18211a0cdc.jsonl: field message.usage.reasoning missing)

operator turns
  2026-12-03T20:44:18.433Z 4.6 min, output A=24469 B=0
  2026-12-03T20:49:31.124Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0
  2026-12-03T20:49:31.973Z 21.6 min, output A=18239 B=81472
  2026-12-03T21:49:28.549Z 0.2 min, output A=1288 B=0
  2026-12-04T07:03:33.635Z 0.2 min, output A=1104 B=0
  2026-12-04T07:05:04.681Z 0.9 min, output A=5541 B=0
  2026-12-04T07:10:08.787Z 2.9 min, output A=8216 B=0
  2026-12-04T07:13:05.496Z 1.0 min, output A=6766 B=21458
  2026-12-04T07:20:20.559Z 0.2 min, output A=1085 B=23136
  2026-12-04T07:27:22.890Z 0.6 min, output A=3784 B=1122
  2026-12-04T07:55:25.643Z 0.2 min, output A=1111 B=0
  2026-12-04T07:57:08.174Z 1.1 min, output A=7758 B=17856
  2026-12-04T08:01:21.482Z 0.1 min, output A=701 B=3232
  2026-12-04T08:01:56.608Z 1.2 min, output A=8317 B=1266
  2026-12-04T08:08:58.708Z 0.1 min, output A=724 B=0
  2026-12-04T08:10:47.398Z 3.4 min, output A=12965 B=0
  2026-12-04T08:18:41.923Z 0.2 min, output A=1099 B=0
  2026-12-04T08:23:25.259Z 0.7 min, output A=4549 B=0
  2026-12-04T08:25:21.184Z 0.4 min, output A=2467 B=27597
  2026-12-04T08:30:44.470Z 0.2 min, output A=762 B=7138
  2026-12-04T08:31:54.493Z 0.7 min, output A=4258 B=979
  2026-12-04T08:33:35.048Z 0.2 min, output A=937 B=0
  2026-12-04T08:34:39.291Z 0.5 min, output A=3355 B=26643
  2026-12-04T08:39:39.851Z 0.1 min, output A=775 B=1263
  2026-12-04T08:44:21.690Z 0.8 min, output A=5113 B=0
  2026-12-04T08:46:58.789Z 0.1 min, output A=804 B=0
  2026-12-04T10:44:52.279Z 0.4 min, output A=2377 B=0
  2026-12-04T10:45:48.695Z 0.7 min, output A=4333 B=0
  2026-12-04T10:52:55.316Z 0.2 min, output A=829 B=0
  2026-12-04T12:07:36.001Z 0.1 min, output A=617 B=0
  2026-12-04T12:08:18.739Z 6.4 min, output A=17472 B=40714
  2026-12-04T12:17:53.535Z 0.6 min, output A=3454 B=10305
  2026-12-04T12:19:59.530Z 0.1 min, output A=310 B=35921
  2026-12-04T12:25:49.250Z 0.1 min, output A=354 B=1478
  2026-12-04T12:28:07.462Z 1.4 min, output A=8320 B=186
  2026-12-04T12:30:04.376Z 0.1 min, output A=572 B=28897
  2026-12-04T12:34:28.944Z 0.5 min, output A=2797 B=1269
  2026-12-04T12:37:08.328Z 0.2 min, output A=1071 B=0
  2026-12-04T12:37:55.541Z 0.9 min, output A=5696 B=0
  2026-12-04T12:39:33.771Z 0.1 min, output A=623 B=0
  2026-12-04T12:40:10.505Z 1.8 min, output A=10587 B=0
  2026-12-04T12:42:07.649Z 0.1 min, output A=794 B=0
  2026-12-04T12:42:42.069Z 0.7 min, output A=4377 B=0
  2026-12-04T12:45:02.084Z 2.2 min, output A=14529 B=0
  2026-12-04T12:47:49.079Z 0.1 min, output A=633 B=0
  2026-12-04T12:48:13.480Z 22.6 min, output A=46981 B=81318
  2026-12-04T13:14:00.318Z 0.1 min, output A=628 B=0
  2026-12-04T13:14:40.943Z 7.9 min, output A=22270 B=13890
  total operator wait 89.6 min
