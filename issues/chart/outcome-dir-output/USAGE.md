chart outcome-dir-output - operator wait 22.4 min, operator turns 1; A=62936, B=71578, C=unmeasured output

window 2026-11-24T17:26:15.000Z to 2026-11-24T17:48:54.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/42352d76-54f3-427c-8033-da1f8655ca00.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 74
  average context per call 165585
  working minutes 22.4
  first turn in window 2026-11-24T17:25:41.597Z 22.4 min
  input_tokens 151
  output_tokens 62936
  cache_read_input_tokens 12086368
  cache_creation_input_tokens 166765

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/08cfa359-ce07-4136-9b91-15e37a9cea2b.jsonl):
  models claude-fable-5-2
  effort high
  turns 4
  calls 55
  average context per call 136090
  working minutes 12.0
  first turn in window 2026-11-24T17:27:10.491Z 5.1 min
  input_tokens 109
  output_tokens 71578
  cache_read_input_tokens 7291578
  cache_creation_input_tokens 193254

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-24T17:25:41.597Z 22.4 min, output A=62936 B=71578
  total operator wait 22.4 min
