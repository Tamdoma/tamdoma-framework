chart focus-order-identity - operator wait 15.4 min, operator turns 1; A=36409, C=27802, B=6598 output

window 2026-10-21T17:24:13.000Z to 2026-10-21T17:39:38.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 0795feab-e752-48f8-b5e5-6cce05c17737):
  models claude-opus-5-5
  effort high
  turns 1
  calls 38
  average context per call 129377
  working minutes 15.4
  first turn in window 2026-10-21T17:23:52.321Z 15.4 min
  input_tokens 71
  output_tokens 36409
  cache_read_input_tokens 4831749
  cache_creation_input_tokens 84496

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-21T17-24-33-026Z_01a15f7e-4482-7740-ab7f-3bc94fdafa1b.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 3
  calls 21
  average context per call 57570
  working minutes 8.5
  first turn in window 2026-10-21T17:27:30.634Z 5.2 min
  input_tokens 74882
  output_tokens 27802
  cache_read_input_tokens 1134084
  cache_creation_input_tokens 0
  reasoning_output_tokens 18314

seat B (harness codex, sessions 01a15f7e-35ba-7973-ae86-0c6c5d1ad44f):
  models gpt-6.1-sol
  effort medium
  turns 3
  calls 19
  average context per call 45762
  working minutes 2.4
  first turn in window 2026-10-21T17:27:29.825Z 1.3 min
  input_tokens 869479
  cached_input_tokens 816640
  output_tokens 6598
  reasoning_output_tokens 1198

operator turns
  2026-10-21T17:23:52.321Z 15.4 min, output A=36569 C=27802 B=6598
  total operator wait 15.4 min
