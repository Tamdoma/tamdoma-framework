chart mirrored-seeds-617-630 - operator wait 48.8 min, operator turns 1; A=113118, B=60360, C=57223, D=89980 output

window 2026-11-13T21:08:54.000Z to 2026-11-13T21:57:39.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/2ceb2adb-b456-4e17-97a7-ccdab42386f4.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 124
  average context per call 172095
  working minutes 48.8
  first turn in window 2026-11-13T21:08:22.730Z 48.8 min (opening reply was split across turns; not the whole map cost)
  input_tokens 258
  output_tokens 113118
  cache_read_input_tokens 20956693
  cache_creation_input_tokens 382798

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/13/rollout-2026-11-13T22-10-05-01a1d6bf-059b-7892-bc62-c8ef28571a9f.jsonl):
  models gpt-6.1-sol
  effort high
  turns 5
  calls 79
  average context per call 171957
  working minutes 32.0
  first turn in window 2026-11-13T21:10:05.637Z 11.4 min
  input_tokens 13584630
  cached_input_tokens 13363712
  output_tokens 60360
  reasoning_output_tokens 29210

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-13T21-10-05-876Z_28732383-7040-4140-8a41-59f1f0d798e8.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 5
  calls 54
  average context per call 98303
  working minutes 15.0
  first turn in window 2026-11-13T21:10:06.563Z 4.8 min
  input_tokens 166845
  output_tokens 57223
  cache_read_input_tokens 5141508
  cache_creation_input_tokens 0
  reasoning_output_tokens 28099

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/09cef1d5-8425-4776-9b09-8e0244d3f5f5.jsonl):
  models claude-fable-5-2
  effort medium
  turns 7
  calls 64
  average context per call 164662
  working minutes 19.4
  first turn in window 2026-11-13T21:10:07.543Z 4.2 min
  input_tokens 135
  output_tokens 89980
  cache_read_input_tokens 10205958
  cache_creation_input_tokens 332246

operator turns
  2026-11-13T21:08:22.730Z 48.8 min, output A=113118 B=60360 C=57223 D=89980
  total operator wait 48.8 min
