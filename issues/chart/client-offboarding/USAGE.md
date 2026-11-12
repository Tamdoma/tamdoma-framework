chart client-offboarding - operator wait 26.1 min, operator turns 1; A=77228, B=31204, C=20738, D=45894 output

window 2026-11-12T19:37:40.000Z to 2026-11-12T20:03:55.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/19d3c74e-f2e4-4b6e-9ab8-b604c683ac25.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 77
  average context per call 192148
  working minutes 26.1
  first turn in window 2026-11-12T19:36:58.996Z 26.1 min
  input_tokens 167
  output_tokens 77228
  cache_read_input_tokens 14632991
  cache_creation_input_tokens 162214

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/12/rollout-2026-11-12T20-38-58-01a1d145-3e45-7810-9d74-b01c4ca250cf.jsonl):
  models gpt-6.1-sol
  effort high
  turns 5
  calls 48
  average context per call 131142
  working minutes 14.4
  first turn in window 2026-11-12T19:38:58.656Z 6.8 min
  input_tokens 6294808
  cached_input_tokens 6130432
  output_tokens 31204
  reasoning_output_tokens 10894

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-12T19-38-58-914Z_56fec9f6-ddf1-4047-9fed-a3cd7e2ca8a1.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 5
  calls 42
  average context per call 54761
  working minutes 6.7
  first turn in window 2026-11-12T19:38:59.687Z 2.5 min
  input_tokens 76587
  output_tokens 20738
  cache_read_input_tokens 2223368
  cache_creation_input_tokens 0
  reasoning_output_tokens 5973

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fbb9cdb6-4bc4-40af-810e-3a40f3027880.jsonl):
  models claude-fable-5-2
  effort medium
  turns 10
  calls 35
  average context per call 130615
  working minutes 8.9
  first turn in window 2026-11-12T19:39:01.089Z 1.3 min
  input_tokens 84
  output_tokens 45894
  cache_read_input_tokens 4418087
  cache_creation_input_tokens 153359

operator turns
  2026-11-12T19:36:58.996Z 26.1 min, output A=77228 B=31204 C=20738 D=45894
  total operator wait 26.1 min
