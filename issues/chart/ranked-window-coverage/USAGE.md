chart ranked-window-coverage - operator wait 18.8 min, operator turns 1; A=46473, B=26377, C=unmeasured output

window 2026-12-03T09:55:16.000Z to 2026-12-03T10:14:06.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b8fb8fca-a8e3-49a0-a92a-c4fa0c185d4a.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 52
  average context per call 158084
  working minutes 18.8
  first turn in window 2026-12-03T09:54:48.846Z 18.8 min
  input_tokens 110
  output_tokens 46473
  cache_read_input_tokens 8094434
  cache_creation_input_tokens 125798

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c3b9e9cb-6937-4a85-8ba6-4b2b10c9e4e0.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 26
  average context per call 113647
  working minutes 4.7
  first turn in window 2026-12-03T09:57:23.542Z 1.8 min
  input_tokens 55
  output_tokens 26377
  cache_read_input_tokens 2832483
  cache_creation_input_tokens 122283

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-03T09:54:48.846Z 18.8 min, output A=47113 B=26377
  total operator wait 18.8 min
