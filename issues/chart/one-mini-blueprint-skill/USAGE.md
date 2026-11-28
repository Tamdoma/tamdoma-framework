chart one-mini-blueprint-skill - operator wait 30.6 min, operator turns 1; A=71967, C=39785, B=unmeasured output

window 2026-11-27T15:08:04.000Z to 2026-11-27T15:38:55.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/419ec034-5062-439e-8f17-7aba70813e5b.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 88
  average context per call 167244
  working minutes 30.6
  first turn in window 2026-11-27T15:07:12.194Z 30.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 182
  output_tokens 71967
  cache_read_input_tokens 14459575
  cache_creation_input_tokens 257673

seat C (harness codex, sessions /home/ivan/.codex/sessions/2026/11/27/rollout-2026-11-27T16-09-58-01a21d8e-5b63-72c1-9428-5a01e0458f39.jsonl):
  models gpt-6.2-sol
  effort high
  turns 6
  calls 76
  average context per call 126412
  working minutes 16.6
  first turn in window 2026-11-27T15:09:58.603Z 2.0 min
  input_tokens 9607326
  cached_input_tokens 9418752
  output_tokens 39785
  reasoning_output_tokens 14933

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-11-27T15:07:12.194Z 30.6 min, output A=71967 C=39785
  total operator wait 30.6 min
