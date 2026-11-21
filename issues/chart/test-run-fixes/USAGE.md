chart test-run-fixes - operator wait 21.9 min, operator turns 1; A=43644, B=39580, C=unmeasured output

window 2026-11-19T15:55:04.000Z to 2026-11-19T16:17:09.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/af9edf72-f0d9-4e33-942c-e4ad2b5f0183.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 47
  average context per call 157113
  working minutes 21.9
  first turn in window 2026-11-19T15:54:42.002Z 21.9 min
  input_tokens 96
  output_tokens 43644
  cache_read_input_tokens 7252239
  cache_creation_input_tokens 131973

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4289e839-3d31-4dff-bbbe-c1bb8b4ceb4b.jsonl):
  models claude-fable-5-2
  effort medium
  turns 3
  calls 38
  average context per call 116455
  working minutes 11.3
  first turn in window 2026-11-19T15:56:17.819Z 4.9 min
  input_tokens 76
  output_tokens 39580
  cache_read_input_tokens 4293020
  cache_creation_input_tokens 132197

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-19T15:54:42.002Z 21.9 min, output A=43644 B=39580
  total operator wait 21.9 min
