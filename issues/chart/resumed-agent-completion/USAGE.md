chart resumed-agent-completion - operator wait 3.6 min, operator turns 1; A=23588 output

window 2026-10-21T07:19:46.000Z to 2026-10-21T07:23:33.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions c93356a7-44d3-49fb-a661-9369b6fa1c82):
  models claude-opus-5-5
  effort medium
  turns 1
  calls 27
  average context per call 171593
  working minutes 3.6
  first turn in window 2026-10-21T07:18:06.574Z 3.6 min
  input_tokens 51
  output_tokens 23588
  cache_read_input_tokens 4586173
  cache_creation_input_tokens 46784

operator turns
  2026-10-21T07:18:06.574Z 3.6 min, output A=23588
  total operator wait 3.6 min
