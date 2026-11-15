chart framework-check-review - operator wait 96.9 min, operator turns 7; A=298093, B=92258, C=56589, D=53152 output

window 2026-11-11T18:22:16.000Z to 2026-11-11T19:09:56.000Z, 2026-11-13T14:17:14.000Z to 2026-11-13T15:37:34.000Z, 2026-11-13T20:31:05.000Z to 2026-11-13T20:33:26.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c0745bf5-3be8-4a18-8a0e-2fb5b2d5d6c6.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1fc79b7a-d2e8-4b83-98cb-b76ab3dc2a06.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/763bac57-da15-41d8-9b56-a261b6237e18.jsonl):
  models claude-fable-5-2, claude-opus-5-5
  effort high
  turns 7
  calls 238
  average context per call 170165
  working minutes 96.9
  first turn in window 2026-11-11T18:21:28.831Z 47.7 min (opening reply was split across turns; not the whole map cost)
  input_tokens 474
  output_tokens 298093
  cache_read_input_tokens 39495110
  cache_creation_input_tokens 1003592

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/11/rollout-2026-11-11T19-24-01-01a1cbda-458e-7972-bd5a-297964a8951b.jsonl + /home/ivan/.codex/sessions/2026/11/13/rollout-2026-11-13T15-21-41-01a1d549-1e1a-7442-a091-673890a2a624.jsonl):
  models gpt-6.1-sol
  effort high
  turns 7
  calls 121
  average context per call 179487
  working minutes 44.8
  first turn in window 2026-11-11T18:24:02.130Z 18.8 min
  input_tokens 21717908
  cached_input_tokens 21220608
  output_tokens 92258
  reasoning_output_tokens 31929

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-13T14-21-41-677Z_f9707997-8a3a-4c34-a28e-95a35cf20ac3.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 5
  calls 59
  average context per call 82633
  working minutes 17.8
  first turn in window 2026-11-13T14:21:42.375Z 3.4 min
  input_tokens 146464
  output_tokens 56589
  cache_read_input_tokens 4728904
  cache_creation_input_tokens 0
  reasoning_output_tokens 32096

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/54422177-09bb-47b9-b8cb-3f11707e86e4.jsonl):
  models claude-fable-5-2
  effort medium
  turns 7
  calls 36
  average context per call 129809
  working minutes 9.8
  first turn in window 2026-11-13T14:21:43.202Z 2.7 min
  input_tokens 81
  output_tokens 53152
  cache_read_input_tokens 4482248
  cache_creation_input_tokens 190806
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/54422177-09bb-47b9-b8cb-3f11707e86e4.jsonl totalCostUSD 10.301087199999998 (whole-session figure; can include other charts)

operator turns
  2026-11-11T18:21:28.831Z 47.7 min, output A=125266 B=68166 C=0 D=0
  2026-11-13T14:16:50.165Z 20.3 min, output A=61395 B=10926 C=31746 D=27492
  2026-11-13T14:59:44.247Z 0.2 min, output A=1341 B=0 C=0 D=0
  2026-11-13T15:10:17.656Z 11.0 min, output A=62015 B=0 C=0 D=0
  2026-11-13T15:21:58.626Z 0.2 min, output A=568 B=0 C=0 D=0
  2026-11-13T15:22:28.214Z 15.1 min, output A=41503 B=13166 C=24843 D=25660
  2026-11-13T20:30:46.355Z 2.4 min, output A=10527 B=0 C=0 D=0
  total operator wait 96.9 min
