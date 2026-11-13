chart log-path-rule - operator wait 23.4 min, operator turns 2; A=82306, B=16341, C=30044, D=34941 output

window 2026-11-12T16:08:33.000Z to 2026-11-12T16:29:54.000Z, 2026-11-12T22:26:42.000Z to 2026-11-12T22:28:58.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/592625dd-64c0-46d0-99a9-84e9ad0328f1.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b058c86e-4e7b-4e44-a83f-b638583c8b1d.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 88
  average context per call 177889
  working minutes 23.4
  first turn in window 2026-11-12T16:08:06.473Z 21.4 min
  input_tokens 182
  output_tokens 82306
  cache_read_input_tokens 15431202
  cache_creation_input_tokens 222882

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/12/rollout-2026-11-12T17-11-37-01a1d087-6714-70a0-995e-d72da41fef6c.jsonl):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 45
  average context per call 102956
  working minutes 7.9
  first turn in window 2026-11-12T16:11:37.249Z 4.1 min
  input_tokens 4633026
  cached_input_tokens 4502272
  output_tokens 16341
  reasoning_output_tokens 5052

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-12T16-11-37-507Z_6f230228-a6a2-4236-a830-94f4d8c2a4ea.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 4
  calls 44
  average context per call 62535
  working minutes 10.6
  first turn in window 2026-11-12T16:11:38.231Z 2.9 min
  input_tokens 94261
  output_tokens 30044
  cache_read_input_tokens 2657264
  cache_creation_input_tokens 0
  reasoning_output_tokens 16004

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/792d5cc8-1d62-4701-8251-0717d718a3f4.jsonl):
  models claude-fable-5-2
  effort medium
  turns 5
  calls 32
  average context per call 124719
  working minutes 6.5
  first turn in window 2026-11-12T16:11:39.639Z 1.8 min
  input_tokens 67
  output_tokens 34941
  cache_read_input_tokens 3845781
  cache_creation_input_tokens 145163
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/792d5cc8-1d62-4701-8251-0717d718a3f4.jsonl totalCostUSD 6.0797678999999984 (whole-session figure; can include other charts)

operator turns
  2026-11-12T16:08:06.473Z 21.4 min, output A=71669 B=16341 C=30044 D=34941
  2026-11-12T22:26:14.495Z 2.0 min, output A=11891 B=0 C=0 D=0
  total operator wait 23.4 min
