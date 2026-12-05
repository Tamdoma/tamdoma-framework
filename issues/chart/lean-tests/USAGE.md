chart lean-tests - operator wait 110.1 min, operator turns 58; A=334992, B=476581, D=13289, C=unmeasured output

window 2026-12-03T20:44:42.000Z to 2026-12-04T13:22:40.000Z, 2026-12-05T07:18:25.000Z to 2026-12-05T07:46:46.000Z, 2026-12-05T18:51:37.000Z to 2026-12-05T19:06:17.721Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0fac1fdf-458f-4216-85f3-d8dc816ce9bf.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e073a36d-06c7-4da8-a803-938a7dee0f15.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fc6b10e2-6347-449d-828b-362961d6ef3e.jsonl):
  models claude-opus-5-5
  effort high
  turns 57
  calls 364
  average context per call 198938
  working minutes 110.1
  first turn in window 2026-12-03T20:44:18.433Z 4.6 min
  input_tokens 834
  output_tokens 334992
  cache_read_input_tokens 71482459
  cache_creation_input_tokens 930239

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/90152f1e-112a-44f1-98eb-76dcd113c6d9.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/398b7286-f9a1-40d8-af19-b9e65dab1b46.jsonl):
  models claude-fable-5-2
  effort high
  turns 18
  calls 239
  average context per call 203342
  working minutes 84.9
  first turn in window 2026-12-03T20:49:37.910Z 4.4 min
  input_tokens 484
  output_tokens 476581
  cache_read_input_tokens 47179618
  cache_creation_input_tokens 1418686
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/90152f1e-112a-44f1-98eb-76dcd113c6d9.jsonl totalCostUSD 71.65281959999997 (whole-session figure; can include other charts)

seat D (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-04T13-25-12-734Z_104a2475-1399-408b-b3a1-b6e23784a54b.jsonl):
  models gpt-6.2-astra
  effort high
  turns 3
  calls unavailable
  working minutes 8.8
  first turn in window 2026-12-05T07:18:51.813Z 5.9 min (opening reply was split across turns; not the whole map cost)
  input_tokens 344394
  output_tokens 13289
  cache_read_input_tokens 2412288
  cache_creation_input_tokens 0
  reasoning_output_tokens 665

seat C: usage unmeasured (unknown harness agy)
seat C: usage unmeasured (unknown harness agy)
seat D: usage unmeasured (/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-04T12-14-15-389Z_d312187a-a3eb-47d1-83e0-0a18211a0cdc.jsonl: field message.usage.reasoning missing)

operator turns
  2026-12-03T20:44:18.433Z 4.6 min, output A=24469 B=0 D=0
  2026-12-03T20:49:31.124Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 D=0
  2026-12-03T20:49:31.973Z 21.6 min, output A=18239 B=81472 D=0
  2026-12-03T21:49:28.549Z 0.2 min, output A=1288 B=0 D=0
  2026-12-04T07:03:33.635Z 0.2 min, output A=1104 B=0 D=0
  2026-12-04T07:05:04.681Z 0.9 min, output A=5541 B=0 D=0
  2026-12-04T07:10:08.787Z 2.9 min, output A=8216 B=0 D=0
  2026-12-04T07:13:05.496Z 1.0 min, output A=6766 B=21458 D=0
  2026-12-04T07:20:20.559Z 0.2 min, output A=1085 B=23136 D=0
  2026-12-04T07:27:22.890Z 0.6 min, output A=3784 B=1122 D=0
  2026-12-04T07:55:25.643Z 0.2 min, output A=1111 B=0 D=0
  2026-12-04T07:57:08.174Z 1.1 min, output A=7758 B=17856 D=0
  2026-12-04T08:01:21.482Z 0.1 min, output A=701 B=3232 D=0
  2026-12-04T08:01:56.608Z 1.2 min, output A=8317 B=1266 D=0
  2026-12-04T08:08:58.708Z 0.1 min, output A=724 B=0 D=0
  2026-12-04T08:10:47.398Z 3.4 min, output A=12965 B=0 D=0
  2026-12-04T08:18:41.923Z 0.2 min, output A=1099 B=0 D=0
  2026-12-04T08:23:25.259Z 0.7 min, output A=4549 B=0 D=0
  2026-12-04T08:25:21.184Z 0.4 min, output A=2467 B=27597 D=0
  2026-12-04T08:30:44.470Z 0.2 min, output A=762 B=7138 D=0
  2026-12-04T08:31:54.493Z 0.7 min, output A=4258 B=979 D=0
  2026-12-04T08:33:35.048Z 0.2 min, output A=937 B=0 D=0
  2026-12-04T08:34:39.291Z 0.5 min, output A=3355 B=26643 D=0
  2026-12-04T08:39:39.851Z 0.1 min, output A=775 B=1263 D=0
  2026-12-04T08:44:21.690Z 0.8 min, output A=5113 B=0 D=0
  2026-12-04T08:46:58.789Z 0.1 min, output A=804 B=0 D=0
  2026-12-04T10:44:52.279Z 0.4 min, output A=2377 B=0 D=0
  2026-12-04T10:45:48.695Z 0.7 min, output A=4333 B=0 D=0
  2026-12-04T10:52:55.316Z 0.2 min, output A=829 B=0 D=0
  2026-12-04T12:07:36.001Z 0.1 min, output A=617 B=0 D=0
  2026-12-04T12:08:18.739Z 6.4 min, output A=17472 B=40714 D=0
  2026-12-04T12:17:53.535Z 0.6 min, output A=3454 B=10305 D=0
  2026-12-04T12:19:59.530Z 0.1 min, output A=310 B=35921 D=0
  2026-12-04T12:25:49.250Z 0.1 min, output A=354 B=1478 D=0
  2026-12-04T12:28:07.462Z 1.4 min, output A=8320 B=186 D=0
  2026-12-04T12:30:04.376Z 0.1 min, output A=572 B=28897 D=0
  2026-12-04T12:34:28.944Z 0.5 min, output A=2797 B=1269 D=0
  2026-12-04T12:37:08.328Z 0.2 min, output A=1071 B=0 D=0
  2026-12-04T12:37:55.541Z 0.9 min, output A=5696 B=0 D=0
  2026-12-04T12:39:33.771Z 0.1 min, output A=623 B=0 D=0
  2026-12-04T12:40:10.505Z 1.8 min, output A=10587 B=0 D=0
  2026-12-04T12:42:07.649Z 0.1 min, output A=794 B=0 D=0
  2026-12-04T12:42:42.069Z 0.7 min, output A=4377 B=0 D=0
  2026-12-04T12:45:02.084Z 2.2 min, output A=14529 B=0 D=0
  2026-12-04T12:47:49.079Z 0.1 min, output A=633 B=0 D=0
  2026-12-04T12:48:13.480Z 22.6 min, output A=46981 B=81318 D=0
  2026-12-04T13:14:00.318Z 0.1 min, output A=628 B=0 D=0
  2026-12-04T13:14:40.943Z 8.0 min, output A=22867 B=13890 D=0
  2026-12-05T07:17:28.250Z 1.3 min, output A=7866 B=18258 D=6308
  2026-12-05T07:22:37.014Z 0.2 min, output A=652 B=12008 D=2899
  2026-12-05T07:24:41.205Z 0.1 min, output A=335 B=1063 D=70
  2026-12-05T07:25:12.141Z 0.1 min, output A=257 B=797 D=0
  2026-12-05T07:27:35.416Z 0.7 min, output A=4319 B=5441 D=432
  2026-12-05T07:29:10.353Z 1.4 min, output A=8133 B=2127 D=821
  2026-12-05T07:39:21.460Z 0.3 min, output A=1635 B=0 D=0
  2026-12-05T07:43:08.378Z 1.0 min, output A=5706 B=9063 D=2618
  2026-12-05T07:45:41.441Z 1.1 min, output A=6745 B=684 D=141
  2026-12-05T18:46:15.132Z 14.2 min, output A=24002 B=0 D=0
  total operator wait 110.1 min
