chart agent-latitude - operator wait 184.0 min, operator turns 25; A=631483, B=57593, C=unmeasured output

window 2026-10-16T09:05:55.000Z to 2026-10-16T13:46:49.449Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 773ba851-3d2f-4491-861b-1432f9e5c45a):
  models claude-opus-5-5
  effort xhigh
  turns 25
  assistant messages 425
  working minutes 184.0
  first turn in window 2026-10-16T09:15:44.015Z 8.8 min (opening reply was split across turns; not the whole map cost)
  input_tokens 864
  output_tokens 631483
  cache_read_input_tokens 63010036
  cache_creation_input_tokens 1838506

seat B (harness codex, sessions 01a13578-96c9-7ec3-b4f7-6adfe5193e3c):
  models gpt-6-astra
  effort medium
  turns 15
  working minutes 38.5
  first turn in window 2026-10-16T09:07:09.865Z 6.6 min
  input_tokens 15816377
  cached_input_tokens 15409152
  output_tokens 57593
  reasoning_output_tokens 2296
  total_tokens 15873970

seat C: usage unmeasured (unknown harness pi)

operator turns
  2026-10-16T09:15:44.015Z 8.8 min, output A=26728 B=1375
  2026-10-16T09:27:38.927Z 0.2 min, output A=958 B=0
  2026-10-16T09:28:25.516Z 5.0 min, output A=31252 B=0
  2026-10-16T09:47:29.936Z 22.4 min, output A=47282 B=6309
  2026-10-16T10:10:06.921Z 0.2 min, output A=1364 B=0
  2026-10-16T10:11:17.614Z 17.7 min, output A=43498 B=6259
  2026-10-16T10:29:19.662Z 2.1 min, output A=13230 B=0
  2026-10-16T10:34:21.456Z 0.3 min, output A=1719 B=0
  2026-10-16T10:35:30.375Z 0.4 min, output A=2637 B=0
  2026-10-16T10:37:10.427Z 0.6 min, output A=3787 B=0
  2026-10-16T10:38:11.338Z 0.1 min, output A=471 B=0
  2026-10-16T10:38:43.672Z 5.3 min, output A=12804 B=1341
  2026-10-16T10:46:53.428Z 0.2 min, output A=1375 B=0
  2026-10-16T10:47:53.938Z 5.4 min, output A=25200 B=0
  2026-10-16T10:53:16.272Z 0.2 min, output A=1094 B=0
  2026-10-16T10:53:51.415Z 0.1 min, output A=670 B=0
  2026-10-16T10:54:43.729Z 32.5 min, output A=101600 B=15193
  2026-10-16T11:27:16.166Z 0.2 min, output A=1535 B=0
  2026-10-16T11:31:14.137Z 18.5 min, output A=57125 B=9326
  2026-10-16T11:51:37.075Z 0.2 min, output A=1007 B=0
  2026-10-16T11:52:31.072Z 15.0 min, output A=64211 B=0
  2026-10-16T12:35:05.055Z 0.2 min, output A=1247 B=0
  2026-10-16T12:35:39.925Z 33.4 min, output A=137637 B=8079
  2026-10-16T13:30:28.878Z 0.2 min, output A=831 B=0
  2026-10-16T13:31:59.439Z 14.8 min, output A=35240 B=1869
  total operator wait 184.0 min
