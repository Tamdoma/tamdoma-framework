chart form-delivery-other-deploys - operator wait 29.2 min, operator turns 1; A=112855, B=21404, C=33153, D=42442 output

window 2026-11-13T20:37:57.000Z to 2026-11-13T21:07:07.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5e69bdd7-3b97-45fa-8b88-0a19dbe6d4b9.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 145
  average context per call 175884
  working minutes 29.2
  first turn in window 2026-11-13T20:37:23.813Z 29.2 min (opening reply was split across turns; not the whole map cost)
  input_tokens 284
  output_tokens 112855
  cache_read_input_tokens 25112539
  cache_creation_input_tokens 390351

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/13/rollout-2026-11-13T21-40-13-01a1d6a3-aebe-7c80-82e6-dafbb6fa3708.jsonl):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 40
  average context per call 110400
  working minutes 11.1
  first turn in window 2026-11-13T20:40:13.918Z 5.6 min
  input_tokens 4416005
  cached_input_tokens 4255872
  output_tokens 21404
  reasoning_output_tokens 5742

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-13T20-40-14-176Z_026a97a3-cb89-467a-b0fd-0ffffe6df8fc.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 4
  calls 54
  average context per call 96225
  working minutes 9.4
  first turn in window 2026-11-13T20:40:16.446Z 4.0 min
  input_tokens 143981
  output_tokens 33153
  cache_read_input_tokens 5052164
  cache_creation_input_tokens 0
  reasoning_output_tokens 15919

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e2c86ce7-1470-4fb1-bdb2-c8433d4cc30e.jsonl):
  models claude-fable-5-2
  effort medium
  turns 5
  calls 40
  average context per call 132675
  working minutes 8.5
  first turn in window 2026-11-13T20:40:17.451Z 2.0 min
  input_tokens 83
  output_tokens 42442
  cache_read_input_tokens 5136054
  cache_creation_input_tokens 170874

operator turns
  2026-11-13T20:37:23.813Z 29.2 min, output A=112855 B=21404 C=33153 D=42442
  total operator wait 29.2 min
