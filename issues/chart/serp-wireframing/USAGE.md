chart serp-wireframing - operator wait 90.0 min, operator turns 9; A=218485, B=20765, C=72546, D=191496 output

window 2026-11-14T08:50:09.000Z to 2026-11-14T09:44:55.000Z, 2026-11-15T19:22:55.000Z to 2026-11-15T20:31:29.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ffa05681-82c6-46f2-a5c4-d0d360b02322.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/2a6e2c2c-fbec-47a6-aedf-7cd9add6587e.jsonl):
  models claude-opus-5-5
  effort high
  turns 8
  calls 189
  average context per call 165330
  working minutes 90.0
  first turn in window 2026-11-14T09:06:55.458Z 3.1 min
  input_tokens 400
  output_tokens 218485
  cache_read_input_tokens 30644022
  cache_creation_input_tokens 603008

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/14/rollout-2026-11-14T10-14-01-01a1d955-cc06-72d0-81e8-2d1da5a2cbe3.jsonl + /home/ivan/.codex/sessions/2026/11/15/rollout-2026-11-15T20-27-43-01a1e0ae-048a-7662-a5d4-eeca7785fdb5.jsonl):
  models gpt-6.1-terra
  effort high
  turns 8
  calls 55
  average context per call 70233
  working minutes 7.9
  first turn in window 2026-11-14T09:14:01.230Z 0.6 min
  input_tokens 3862835
  cached_input_tokens 3665920
  output_tokens 20765
  reasoning_output_tokens 1231

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-14T09-14-01-466Z_c33490cb-f8c1-4d70-9acd-cef72a187375.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-15T19-27-43-624Z_ada29438-d539-4a9d-b629-5e60c2d848b9.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 8
  calls 84
  average context per call 82263
  working minutes 20.5
  first turn in window 2026-11-14T09:14:02.149Z 1.2 min
  input_tokens 288353
  output_tokens 72546
  cache_read_input_tokens 6621736
  cache_creation_input_tokens 0
  reasoning_output_tokens 38605

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/07e66fa8-21f3-44aa-86cb-64335fc09a7b.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/42f7a79b-5254-4053-97b0-ec6317e34353.jsonl):
  models claude-fable-5-2
  effort high
  turns 16
  calls 83
  average context per call 144153
  working minutes 36.7
  first turn in window 2026-11-14T09:14:02.967Z 1.3 min
  input_tokens 188
  output_tokens 191496
  cache_read_input_tokens 11386372
  cache_creation_input_tokens 578149

operator turns
  2026-11-14T08:50:31.192Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 C=0 D=0
  2026-11-14T09:06:55.458Z 3.1 min, output A=17740 B=0 C=0 D=0
  2026-11-14T09:11:47.900Z 4.6 min, output A=21325 B=1504 C=4326 D=6841
  2026-11-14T09:16:26.047Z 0.4 min, output A=2259 B=0 C=0 D=0
  2026-11-14T09:17:24.458Z 0.2 min, output A=1401 B=0 C=0 D=0
  2026-11-14T09:21:34.883Z 11.4 min, output A=30502 B=5362 C=11506 D=29098
  2026-11-14T09:40:54.630Z 0.3 min, output A=1352 B=0 C=0 D=0
  2026-11-14T09:43:28.185Z 1.4 min, output A=6909 B=0 C=0 D=0
  2026-11-15T19:22:19.806Z 68.6 min, output A=138093 B=13899 C=56714 D=155557
  total operator wait 90.0 min
