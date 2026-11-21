chart composition-contracts - operator wait 38.7 min, operator turns 1; A=99668, B=39508, D=147872 output

window 2026-11-20T23:15:36.000Z to 2026-11-20T23:54:22.601Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/2feab585-6172-49cf-a5e2-aa2782c54e31.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 105
  average context per call 165186
  working minutes 38.7
  first turn in window 2026-11-20T23:15:06.035Z 38.7 min (opening reply was split across turns; not the whole map cost)
  input_tokens 207
  output_tokens 99668
  cache_read_input_tokens 17027446
  cache_creation_input_tokens 316889

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/21/rollout-2026-11-21T00-16-56-01a1fb3f-ab19-7580-a770-ddf932c24201.jsonl):
  models gpt-6.2-astra
  effort high
  turns 4
  calls 79
  average context per call 137937
  working minutes 16.5
  first turn in window 2026-11-20T23:16:56.617Z 8.7 min
  input_tokens 10896987
  cached_input_tokens 10690816
  output_tokens 39508
  reasoning_output_tokens 5201

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e75a33ab-c8e6-46ef-afa0-2919207cc720.jsonl):
  models claude-fable-5-2
  effort high
  turns 4
  calls 93
  average context per call 176378
  working minutes 26.1
  first turn in window 2026-11-20T23:16:58.305Z 15.4 min (opening reply was split across turns; not the whole map cost)
  input_tokens 183
  output_tokens 147872
  cache_read_input_tokens 15938000
  cache_creation_input_tokens 464946

operator turns
  2026-11-20T23:15:06.035Z 38.7 min, output A=99668 B=39508 D=147872
  total operator wait 38.7 min
