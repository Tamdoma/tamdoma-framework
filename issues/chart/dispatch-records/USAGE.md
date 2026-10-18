chart dispatch-records - operator wait 102.8 min, operator turns 1; A=390764, B=58986 output

legacy window 2026-10-17T18:04:35.000Z to 2026-10-17T19:47:29.180Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 773ba851-3d2f-4491-861b-1432f9e5c45a):
  models claude-opus-5-5
  effort xhigh, high
  turns 1
  calls 252
  average context per call 143450
  working minutes 102.8
  first turn in window 2026-10-17T17:41:54.306Z 102.8 min (opening reply was split across turns; not the whole map cost)
  input_tokens 504
  output_tokens 390764
  cache_read_input_tokens 35122859
  cache_creation_input_tokens 1026078

seat B (harness codex, sessions 01a14ad0-9af1-7b03-828a-abef37155db7):
  models gpt-6-astra
  effort high
  turns 7
  calls 96
  average context per call 138155
  working minutes 27.6
  first turn in window 2026-10-17T18:13:18.120Z 6.3 min
  input_tokens 13262918
  cached_input_tokens 12769536
  output_tokens 58986
  reasoning_output_tokens 12579

operator turns
  2026-10-17T17:41:54.306Z 102.8 min, output A=390764 B=58986
  total operator wait 102.8 min
