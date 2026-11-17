chart framework-proxy-gates - operator wait 27.8 min, operator turns 13; A=84156, B=17291, C=39557, D=136327 output

window 2026-11-17T14:51:45.000Z to 2026-11-17T16:42:12.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/2a6e2c2c-fbec-47a6-aedf-7cd9add6587e.jsonl):
  models claude-opus-5-5
  effort medium
  turns 12
  calls 75
  average context per call 191224
  working minutes 27.8
  first turn in window 2026-11-17T14:50:55.736Z 0.7 min
  input_tokens 166
  output_tokens 84156
  cache_read_input_tokens 13952686
  cache_creation_input_tokens 388924

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/17/rollout-2026-11-17T15-51-47-01a1e9fe-1c95-7c63-bf25-c567903b31b7.jsonl):
  models gpt-6.1-terra
  effort high
  turns 6
  calls 35
  average context per call 97107
  working minutes 6.4
  first turn in window 2026-11-17T14:51:47.375Z 1.9 min
  input_tokens 3398737
  cached_input_tokens 3264384
  output_tokens 17291
  reasoning_output_tokens 1254

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-17T14-51-47-643Z_dfb42fdf-e3a4-4917-9abb-14b2ad74afef.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 6
  calls 63
  average context per call 82492
  working minutes 39.9
  first turn in window 2026-11-17T14:51:50.511Z 18.5 min
  input_tokens 136094
  output_tokens 39557
  cache_read_input_tokens 5060876
  cache_creation_input_tokens 0
  reasoning_output_tokens 17992

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fb7e5254-f6fd-43d8-aa68-13d02b12f67f.jsonl):
  models claude-fable-5-2
  effort high
  turns 15
  calls 54
  average context per call 165662
  working minutes 24.2
  first turn in window 2026-11-17T14:51:51.500Z 2.6 min
  input_tokens 131
  output_tokens 136327
  cache_read_input_tokens 8472480
  cache_creation_input_tokens 473112

operator turns
  2026-11-17T14:50:55.736Z 0.7 min, output A=5376 B=5204 C=99 D=16125
  2026-11-17T14:53:40.765Z 0.0 min, output A=105 B=43 C=4822 D=25435
  2026-11-17T15:08:38.651Z 0.1 min, output A=96 B=0 C=6586 D=856
  2026-11-17T15:10:17.694Z 2.0 min, output A=5604 B=1306 C=3050 D=4521
  2026-11-17T15:27:00.827Z 0.2 min, output A=1124 B=0 C=0 D=0
  2026-11-17T16:00:47.778Z 1.4 min, output A=4440 B=6285 C=0 D=11021
  2026-11-17T16:03:42.398Z 0.0 min, output A=83 B=47 C=79 D=17115
  2026-11-17T16:06:31.420Z 0.0 min, output A=75 B=0 C=13527 D=1453
  2026-11-17T16:15:17.493Z 11.0 min, output A=36968 B=4360 C=8748 D=14653
  2026-11-17T16:26:52.949Z 0.1 min, output A=83 B=46 C=2586 D=6244
  2026-11-17T16:27:24.594Z 0.0 min, output A=73 B=0 C=60 D=0
  2026-11-17T16:28:21.427Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 C=0 D=14188
  2026-11-17T16:29:57.533Z 12.2 min, output A=31940 B=0 C=0 D=24716
  total operator wait 27.8 min
