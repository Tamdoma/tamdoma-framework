chart report-owner-sweep - operator wait 11.6 min, operator turns 3; A=97645 (subagents 66806), B=9641 (subagents 0), C=4664 (subagents unmeasured) output

window 2026-11-25T10:38:30.000Z to 2026-11-25T10:44:26.000Z, 2026-12-01T12:51:13.000Z to 2026-12-01T12:56:44.000Z, 2026-12-14T08:52:29.000Z to 2026-12-14T08:52:38.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/55d03b0d-e499-4ba5-b9af-01254fd5ea9d.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/85728cfd-4ac2-4ba0-a048-f1e5cc7dc0ea.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5f8c744c-2232-4684-8dcb-6aedcb0a4d45.jsonl):
  models claude-opus-5-5
  effort high, medium
  turns 3
  calls 36
  average context per call 159312
  working minutes 11.6
  first turn in window 2026-11-25T10:35:53.068Z 5.9 min
  input_tokens 73
  output_tokens 30839
  cache_read_input_tokens 5651978
  cache_creation_input_tokens 83184
  subagents calls 88, input_tokens 180, output_tokens 66806, cache_read_input_tokens 3119439, cache_creation_input_tokens 436420

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/06cab3c9-d2be-4cac-bce3-6fdcb983a9dd.jsonl):
  models claude-fable-5-2
  effort medium
  turns 1
  calls unavailable
  working minutes 2.1
  first turn in window 2026-12-01T12:52:03.705Z 2.1 min
  input_tokens 29
  output_tokens 9641
  cache_read_input_tokens 2727766
  cache_creation_input_tokens 31389
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-25T10-38-56-674Z_e80923d3-9490-4133-864c-0ac6cdaf9e80.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 1
  calls unavailable
  working minutes 3.5
  first turn in window 2026-11-25T10:38:58.707Z 3.5 min
  input_tokens 33219
  output_tokens 4664
  cache_read_input_tokens 82640
  cache_creation_input_tokens 0
  reasoning_output_tokens 2835
  subagents unmeasured (pi)

seat B: usage unmeasured (unknown harness agy)
seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-25T10:35:53.068Z 5.9 min, output A=19372 B=0 C=4664
  2026-12-01T12:45:08.840Z 5.5 min, output A=14005 B=9641 C=0
  2026-12-14T08:51:45.019Z 0.1 min, output A=663 B=0 C=0
  total operator wait 11.6 min
