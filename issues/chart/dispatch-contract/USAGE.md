chart dispatch-contract - operator wait 116.4 min, operator turns 1; A=188115, B=67876, C=52204, D=98341 output

window 2026-11-12T14:10:32.000Z to 2026-11-12T16:07:06.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1eef7b68-aa92-4d2a-a7a0-c5f5580c6312.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 209
  average context per call 175036
  working minutes 116.4
  first turn in window 2026-11-12T14:09:58.987Z 116.4 min (opening reply was split across turns; not the whole map cost)
  input_tokens 443
  output_tokens 188115
  cache_read_input_tokens 36020844
  cache_creation_input_tokens 561158

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/12/rollout-2026-11-12T15-11-42-01a1d019-9f0d-7601-aff7-6bf527c31371.jsonl):
  models gpt-6.1-sol
  effort high
  turns 11
  calls 114
  average context per call 198489
  working minutes 39.0
  first turn in window 2026-11-12T14:11:42.641Z 6.2 min
  input_tokens 22627704
  cached_input_tokens 22365056
  output_tokens 67876
  reasoning_output_tokens 27878

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-12T14-11-42-925Z_2c0e45b3-aa78-4510-bd87-20113d3155fd.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 11
  calls 89
  average context per call 66811
  working minutes 86.4
  first turn in window 2026-11-12T14:11:44.039Z 8.9 min
  input_tokens 122973
  output_tokens 52204
  cache_read_input_tokens 5823188
  cache_creation_input_tokens 0
  reasoning_output_tokens 18307

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4f342ca3-a55b-4211-8891-fd834385db30.jsonl):
  models claude-fable-5-2
  effort medium
  turns 18
  calls 78
  average context per call 169550
  working minutes 20.1
  first turn in window 2026-11-12T14:11:45.591Z 1.7 min
  input_tokens 182
  output_tokens 98341
  cache_read_input_tokens 12893291
  cache_creation_input_tokens 331405

operator turns
  2026-11-12T14:09:58.987Z 116.4 min, output A=188115 B=67876 C=52204 D=98341
  total operator wait 116.4 min
