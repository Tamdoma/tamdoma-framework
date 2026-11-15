chart directions-duplicate-site - operator wait 30.0 min, operator turns 2; A=79076, B=31031, C=11599, D=13550 output

window 2026-11-11T17:29:33.000Z to 2026-11-11T17:48:06.000Z, 2026-11-13T15:38:39.000Z to 2026-11-13T15:50:20.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/72187d12-c366-4a9a-9ee1-04b611a9e385.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e92b33d7-3889-4bf3-9e57-c3bea4890efc.jsonl):
  models claude-fable-5-2, claude-opus-5-5
  effort high
  turns 2
  calls 86
  average context per call 149966
  working minutes 30.0
  first turn in window 2026-11-11T17:28:57.480Z 18.6 min
  input_tokens 174
  output_tokens 79076
  cache_read_input_tokens 12654897
  cache_creation_input_tokens 242009

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/11/rollout-2026-11-11T18-30-47-01a1cba9-86e9-71e3-b13a-435507f3544b.jsonl + /home/ivan/.codex/sessions/2026/11/13/rollout-2026-11-13T16-43-35-01a1d594-18bf-7c81-b7c6-ad450d60c43b.jsonl):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 57
  average context per call 110273
  working minutes 14.3
  first turn in window 2026-11-11T17:30:47.626Z 9.1 min
  input_tokens 6285535
  cached_input_tokens 6067712
  output_tokens 31031
  reasoning_output_tokens 5315

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-13T15-43-35-461Z_d9fef717-dd80-4849-a0aa-f88575e9f78f.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 1
  calls 16
  average context per call 37555
  working minutes 4.4
  first turn in window 2026-11-13T15:43:37.631Z 4.4 min
  input_tokens 59620
  output_tokens 11599
  cache_read_input_tokens 541260
  cache_creation_input_tokens 0
  reasoning_output_tokens 7219

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/67d781eb-aa5f-4524-a513-ead20b47c3c8.jsonl):
  models claude-fable-5-2
  effort medium
  turns 1
  calls 13
  average context per call 88295
  working minutes 2.5
  first turn in window 2026-11-13T15:43:38.615Z 2.5 min
  input_tokens 25
  output_tokens 13550
  cache_read_input_tokens 1065387
  cache_creation_input_tokens 82420

operator turns
  2026-11-11T17:28:57.480Z 18.6 min, output A=49399 B=27516 C=0 D=0
  2026-11-13T15:38:24.796Z 11.4 min, output A=35099 B=3515 C=11599 D=13550
  total operator wait 30.0 min
