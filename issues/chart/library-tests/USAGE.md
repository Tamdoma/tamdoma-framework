chart library-tests - operator wait 28.4 min, operator turns 3; A=52508, B=18481, C=22056, D=26978 output

window 2026-11-12T22:55:30.000Z to 2026-11-12T23:26:26.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/84839503-9bed-4043-a402-caa8d4454841.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 58
  average context per call 166619
  working minutes 28.4
  first turn in window 2026-11-12T22:58:02.689Z 28.4 min
  input_tokens 126
  output_tokens 52508
  cache_read_input_tokens 9565809
  cache_creation_input_tokens 97946

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/12/rollout-2026-11-12T23-59-26-01a1d1fc-c641-7520-aed5-82198c0ab9bd.jsonl):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 49
  average context per call 90274
  working minutes 9.3
  first turn in window 2026-11-12T22:59:26.591Z 5.5 min
  input_tokens 4423418
  cached_input_tokens 4213248
  output_tokens 18481
  reasoning_output_tokens 7535

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-12T22-59-26-898Z_c3521774-8879-413f-bb95-b96ccce6d6d9.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 4
  calls 54
  average context per call 52964
  working minutes 19.7
  first turn in window 2026-11-12T22:59:27.786Z 16.2 min
  input_tokens 133789
  output_tokens 22056
  cache_read_input_tokens 2726264
  cache_creation_input_tokens 0
  reasoning_output_tokens 10020

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fb9f4cb2-cfa8-45f9-b6f4-8ac0f859da67.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 32
  average context per call 98317
  working minutes 13.4
  first turn in window 2026-11-12T22:59:29.242Z 10.4 min
  input_tokens 67
  output_tokens 26978
  cache_read_input_tokens 3042774
  cache_creation_input_tokens 103294

operator turns
  2026-11-12T22:54:01.655Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 C=0 D=0
  2026-11-12T22:57:20.040Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 C=0 D=0
  2026-11-12T22:58:02.689Z 28.4 min, output A=52508 B=18481 C=22056 D=26978
  total operator wait 28.4 min
