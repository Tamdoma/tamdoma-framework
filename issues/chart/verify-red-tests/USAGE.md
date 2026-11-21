chart verify-red-tests - operator wait 28.9 min, operator turns 1; A=81548, B=16250, D=88744, C=unmeasured output

window 2026-11-20T18:17:13.000Z to 2026-11-20T18:46:05.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1feb4c08-9940-49ac-9223-131f1c4eb072.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 102
  average context per call 176988
  working minutes 28.9
  first turn in window 2026-11-20T18:16:36.912Z 28.9 min (opening reply was split across turns; not the whole map cost)
  input_tokens 216
  output_tokens 81548
  cache_read_input_tokens 17782302
  cache_creation_input_tokens 270295

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/20/rollout-2026-11-20T19-22-48-01a1fa32-6263-7fa1-b7a2-10e07c32d53d.jsonl):
  models gpt-6.2-astra
  effort high
  turns 5
  calls 55
  average context per call 90383
  working minutes 8.4
  first turn in window 2026-11-20T18:22:48.560Z 2.5 min
  input_tokens 4971074
  cached_input_tokens 4850560
  output_tokens 16250
  reasoning_output_tokens 3274

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/a31d7569-3400-4b56-a970-f04e443510da.jsonl):
  models claude-fable-5-2
  effort high
  turns 5
  calls 74
  average context per call 173889
  working minutes 15.6
  first turn in window 2026-11-20T18:22:52.343Z 6.5 min
  input_tokens 147
  output_tokens 88744
  cache_read_input_tokens 12607709
  cache_creation_input_tokens 259912

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-20T18:16:36.912Z 28.9 min, output A=81548 B=16250 D=88744
  total operator wait 28.9 min
