chart url-indexing - operator wait 9.6 min, operator turns 1; A=32992, C=10146, B=unmeasured output

window 2026-12-10T18:56:34.000Z to 2026-12-10T19:06:11.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/45f80d21-f660-4394-b169-1c85f8a5eaa4.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 22
  average context per call 205703
  working minutes 9.6
  first turn in window 2026-12-10T18:56:28.180Z 9.6 min
  input_tokens 45
  output_tokens 32992
  cache_read_input_tokens 4285479
  cache_creation_input_tokens 239949

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework-issues-chart-url-indexing/e3fa78ce-8038-4413-ac73-165d2b5c9ca2.jsonl):
  models claude-fable-5-2
  effort medium
  turns 1
  calls 8
  average context per call 77938
  working minutes 1.8
  first turn in window 2026-12-10T19:00:32.196Z 1.8 min
  input_tokens 16
  output_tokens 10146
  cache_read_input_tokens 525648
  cache_creation_input_tokens 97843

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-10T18:56:28.180Z 9.6 min, output A=36471 C=10146
  total operator wait 9.6 min
