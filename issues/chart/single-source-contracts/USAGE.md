chart single-source-contracts - operator wait 59.9 min, operator turns 2; A=116183, B=23945, D=61532, E=53069, C=unmeasured output

window 2026-11-18T10:25:13.000Z to 2026-11-18T11:30:20.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/a54ac907-659b-4f74-84bc-d354fca059ab.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 118
  average context per call 170904
  working minutes 59.9
  first turn in window 2026-11-18T10:24:40.518Z 58.8 min (opening reply was split across turns; not the whole map cost)
  input_tokens 247
  output_tokens 116183
  cache_read_input_tokens 19815410
  cache_creation_input_tokens 350982

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T10-26-02-954Z_751e6ff7-aa41-4135-9331-179142df8bd3.jsonl):
  models gpt-6.2-astra
  effort high
  turns 4
  calls 58
  average context per call 87463
  working minutes 15.7
  first turn in window 2026-11-18T10:26:03.928Z 8.2 min
  input_tokens 150730
  output_tokens 23945
  cache_read_input_tokens 4922112
  cache_creation_input_tokens 0
  reasoning_output_tokens 1212

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/053f15af-ed8f-4563-80e7-607c3d3de7da.jsonl):
  models claude-fable-5-2
  effort medium
  turns 7
  calls 38
  average context per call 159840
  working minutes 10.4
  first turn in window 2026-11-18T10:26:07.326Z 1.2 min
  input_tokens 85
  output_tokens 61532
  cache_read_input_tokens 5862351
  cache_creation_input_tokens 211495

seat E (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T10-26-07-668Z_d5e88dd5-9af2-4f6a-a43b-65877432f9e4.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 4
  calls 43
  average context per call 98703
  working minutes 16.1
  first turn in window 2026-11-18T10:26:08.604Z 4.9 min
  input_tokens 152348
  output_tokens 53069
  cache_read_input_tokens 4091900
  cache_creation_input_tokens 0
  reasoning_output_tokens 23243

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-18T10:24:40.518Z 58.8 min, output A=110358 B=23945 D=61532 E=53069
  2026-11-18T11:29:05.794Z 1.1 min, output A=5825 B=0 D=0 E=0
  total operator wait 59.9 min
