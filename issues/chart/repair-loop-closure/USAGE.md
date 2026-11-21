chart repair-loop-closure - operator wait 32.7 min, operator turns 1; A=98442, B=25141, D=121497 output

window 2026-11-20T19:17:39.000Z to 2026-11-20T19:50:26.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/8a374a9c-332c-4a3b-8086-6d1f710eec9a.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 91
  average context per call 176792
  working minutes 32.7
  first turn in window 2026-11-20T19:17:00.281Z 32.7 min (opening reply was split across turns; not the whole map cost)
  input_tokens 186
  output_tokens 98442
  cache_read_input_tokens 15782837
  cache_creation_input_tokens 305064

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/20/rollout-2026-11-20T20-18-32-01a1fa65-67c0-7492-b2fe-c6b63a3ff064.jsonl):
  models gpt-6.2-astra
  effort high
  turns 5
  calls 54
  average context per call 122425
  working minutes 11.3
  first turn in window 2026-11-20T19:18:32.360Z 6.1 min
  input_tokens 6610943
  cached_input_tokens 6452480
  output_tokens 25141
  reasoning_output_tokens 3295

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ea046aa9-e940-4dd9-b134-1c249e9d9551.jsonl):
  models claude-fable-5-2
  effort high
  turns 5
  calls 88
  average context per call 163980
  working minutes 20.8
  first turn in window 2026-11-20T19:18:37.693Z 11.5 min (opening reply was split across turns; not the whole map cost)
  input_tokens 172
  output_tokens 121497
  cache_read_input_tokens 14026837
  cache_creation_input_tokens 403225

operator turns
  2026-11-20T19:17:00.281Z 32.7 min, output A=98442 B=25141 D=121497
  total operator wait 32.7 min
