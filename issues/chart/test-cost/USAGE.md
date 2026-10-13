chart test-cost - operator wait 97.9 min, operator turns 31; A=184771, B=33415, C=unmeasured output

window 2026-10-13T13:13:31.000Z to 2026-10-13T19:46:33.717Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions cfe3f182-ee22-4083-abee-b4fb35991889):
  models claude-opus-5-5
  effort medium
  turns 29
  assistant messages 216
  working minutes 97.9
  first turn in window 2026-10-13T13:22:17.183Z 0.2 min
  input_tokens 436
  output_tokens 184771
  cache_read_input_tokens 27149893
  cache_creation_input_tokens 614818

seat B (harness codex, sessions 01a134d0-b364-7950-8580-3a72a796b534 + 01a13539-de42-7a81-870f-9af07464b724):
  models gpt-6-astra
  effort medium
  turns 14
  working minutes 27.7
  input_tokens 11535023
  cached_input_tokens 11288576
  output_tokens 33415
  reasoning_output_tokens 2726
  total_tokens 11568438

seat C: usage unmeasured (unknown harness pi)

operator turns
  2026-10-13T13:22:17.183Z 0.2 min, output A=1299 B=0
  2026-10-13T13:33:35.166Z 10.2 min, output A=19607 B=6328
  2026-10-13T13:45:28.298Z 0.2 min, output A=1145 B=0
  2026-10-13T13:46:31.276Z 0.6 min, output A=3444 B=0
  2026-10-13T13:50:59.780Z 12.4 min, output A=11076 B=7861
  2026-10-13T14:04:09.571Z 2.3 min, output A=8334 B=0
  2026-10-13T14:30:09.117Z 0.2 min, output A=730 B=0
  2026-10-13T14:30:59.582Z 6.7 min, output A=7156 B=4082
  2026-10-13T15:04:06.271Z 0.2 min, output A=870 B=0
  2026-10-13T15:09:04.543Z 14.8 min, output A=17422 B=4564
  2026-10-13T15:28:12.138Z 0.2 min, output A=1117 B=0
  2026-10-13T15:29:25.685Z 1.0 min, output A=4251 B=0
  2026-10-13T15:30:24.710Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0
  2026-10-13T15:30:24.730Z 0.6 min, output A=2934 B=0
  2026-10-13T15:31:31.662Z 12.0 min, output A=27656 B=2043
  2026-10-13T18:30:28.724Z 0.1 min, output A=613 B=0
  2026-10-13T18:30:49.193Z 0.1 min, output A=828 B=0
  2026-10-13T18:31:02.981Z 0.1 min, output A=362 B=0
  2026-10-13T18:31:18.080Z 1.0 min, output A=4057 B=0
  2026-10-13T18:34:01.341Z 6.8 min, output A=10899 B=1824
  2026-10-13T19:05:07.712Z 0.2 min, output A=858 B=0
  2026-10-13T19:06:06.744Z 0.9 min, output A=2213 B=0
  2026-10-13T19:07:24.441Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0
  2026-10-13T19:07:26.462Z 0.9 min, output A=3325 B=0
  2026-10-13T19:08:21.281Z 0.2 min, output A=659 B=0
  2026-10-13T19:09:15.214Z 0.6 min, output A=1398 B=0
  2026-10-13T19:10:06.746Z 1.3 min, output A=4893 B=0
  2026-10-13T19:13:31.494Z 0.5 min, output A=2218 B=0
  2026-10-13T19:15:12.753Z 5.2 min, output A=13554 B=0
  2026-10-13T19:27:24.473Z 0.7 min, output A=2420 B=0
  2026-10-13T19:28:35.310Z 17.9 min, output A=14685 B=3338
  total operator wait 97.9 min
