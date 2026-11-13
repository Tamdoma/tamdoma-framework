chart domain-lane - operator wait 84.6 min, operator turns 28; A=203837, B=98914, C=108511, D=127981 output

window 2026-11-12T12:49:20.000Z to 2026-11-12T14:08:58.000Z, 2026-11-12T21:55:14.000Z to 2026-11-12T22:25:20.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f13b4033-7804-4cac-8246-4184dbcd37f6.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/80bcf078-daf4-4f09-8179-8bc40009f7e4.jsonl):
  models claude-opus-5-5
  effort high
  turns 28
  calls 248
  average context per call 171179
  working minutes 84.6
  first turn in window 2026-11-12T12:48:48.525Z 37.3 min (opening reply was split across turns; not the whole map cost)
  input_tokens 559
  output_tokens 203837
  cache_read_input_tokens 41914699
  cache_creation_input_tokens 537065

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/12/rollout-2026-11-12T13-50-13-01a1cfcf-048b-7961-b3b7-42e76c9d6c97.jsonl + /home/ivan/.codex/sessions/2026/11/12/rollout-2026-11-12T23-01-06-01a1d1c7-608c-75c1-9cb8-f9b1577d40af.jsonl):
  models gpt-6.1-sol
  effort high
  turns 17
  calls 133
  average context per call 182358
  working minutes 59.4
  first turn in window 2026-11-12T12:50:13.516Z 7.0 min
  input_tokens 24253675
  cached_input_tokens 23915904
  output_tokens 98914
  reasoning_output_tokens 55109

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-12T12-50-13-928Z_fee7eea1-c2de-488a-b8b2-a85a1bcc504a.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-12T22-01-07-344Z_0adf100a-19c8-432c-b54f-434d5d76f363.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 17
  calls 203
  average context per call 100957
  working minutes 49.4
  first turn in window 2026-11-12T12:50:17.964Z 3.9 min
  input_tokens 312919
  output_tokens 108511
  cache_read_input_tokens 20181372
  cache_creation_input_tokens 0
  reasoning_output_tokens 59702

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5983dae2-f8bf-46cb-968a-6728fb504395.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0bf10451-8384-4576-b1d1-eef815a3e024.jsonl):
  models claude-fable-5-2
  effort medium
  turns 23
  calls 98
  average context per call 152461
  working minutes 25.9
  first turn in window 2026-11-12T12:50:19.986Z 1.3 min
  input_tokens 229
  output_tokens 127981
  cache_read_input_tokens 14457237
  cache_creation_input_tokens 483704
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5983dae2-f8bf-46cb-968a-6728fb504395.jsonl totalCostUSD 24.601806000000014 (whole-session figure; can include other charts)

operator turns
  2026-11-12T12:48:48.525Z 37.3 min, output A=69870 B=41267 C=37881 D=50847
  2026-11-12T13:26:52.138Z 0.2 min, output A=619 B=0 C=1624 D=529
  2026-11-12T13:27:22.796Z 0.5 min, output A=2288 B=4601 C=62 D=0
  2026-11-12T13:28:58.705Z 1.0 min, output A=6378 B=154 C=1550 D=3024
  2026-11-12T13:30:26.335Z 0.1 min, output A=566 B=1254 C=561 D=401
  2026-11-12T13:30:47.583Z 0.2 min, output A=195 B=434 C=19 D=0
  2026-11-12T13:31:02.841Z 0.9 min, output A=4570 B=157 C=1572 D=1964
  2026-11-12T13:32:02.429Z 0.1 min, output A=190 B=1236 C=19 D=0
  2026-11-12T13:32:20.592Z 0.7 min, output A=3508 B=1939 C=4068 D=8782
  2026-11-12T13:34:36.001Z 0.0 min, output A=90 B=0 C=4355 D=1047
  2026-11-12T13:35:38.995Z 0.0 min, output A=66 B=10095 C=93 D=0
  2026-11-12T13:40:26.445Z 2.1 min, output A=9806 B=153 C=163 D=2975
  2026-11-12T13:42:38.349Z 0.1 min, output A=513 B=0 C=2432 D=579
  2026-11-12T13:43:05.406Z 0.3 min, output A=1035 B=2777 C=0 D=0
  2026-11-12T13:43:49.520Z 1.1 min, output A=5860 B=153 C=0 D=3320
  2026-11-12T13:45:18.274Z 0.2 min, output A=1074 B=4371 C=2394 D=376
  2026-11-12T13:47:21.066Z 0.2 min, output A=987 B=47 C=1478 D=0
  2026-11-12T13:47:35.971Z 0.7 min, output A=4059 B=107 C=2684 D=2485
  2026-11-12T13:49:12.841Z 0.1 min, output A=488 B=5184 C=53 D=1595
  2026-11-12T13:51:42.979Z 0.1 min, output A=408 B=50 C=0 D=1360
  2026-11-12T13:51:58.499Z 0.8 min, output A=4012 B=107 C=745 D=2575
  2026-11-12T13:52:59.379Z 0.2 min, output A=652 B=0 C=501 D=279
  2026-11-12T13:53:10.125Z 0.1 min, output A=181 B=1684 C=19 D=0
  2026-11-12T13:53:50.545Z 3.5 min, output A=19232 B=1705 C=5726 D=8254
  2026-11-12T13:59:25.995Z 0.5 min, output A=2172 B=3893 C=93 D=3783
  2026-11-12T14:00:34.370Z 0.4 min, output A=2240 B=8295 C=0 D=703
  2026-11-12T14:05:59.731Z 3.0 min, output A=10666 B=123 C=0 D=0
  2026-11-12T21:54:45.061Z 30.1 min, output A=52426 B=9128 C=40419 D=33103
  total operator wait 84.6 min
