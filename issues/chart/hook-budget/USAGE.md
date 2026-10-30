chart hook-budget - operator wait 58.6 min, operator turns 1; A=69019, C=69904, B=75286 output

window 2026-10-29T07:14:09.000Z to 2026-10-29T08:12:58.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions db276aa6-045c-47f3-b845-d0b785cac07d):
  models claude-opus-5-5
  effort high
  turns 1
  calls 50
  average context per call 251572
  working minutes 58.6
  first turn in window 2026-10-29T07:13:30.257Z 58.6 min
  input_tokens 95
  output_tokens 69019
  cache_read_input_tokens 12351265
  cache_creation_input_tokens 227242

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-29T07-14-42-719Z_01a18682-d19f-74ad-b4da-5eb6f5680d4b.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 7
  calls 91
  average context per call 115182
  working minutes 34.9
  first turn in window 2026-10-29T07:14:52.639Z 14.3 min
  input_tokens 187892
  output_tokens 69904
  cache_read_input_tokens 10293704
  cache_creation_input_tokens 0
  reasoning_output_tokens 33164

seat B (harness codex, sessions 01a18682-c19a-7440-a78c-05677b4ce146):
  models gpt-6.1-sol
  effort high
  turns 7
  calls 115
  average context per call 202105
  working minutes 52.1
  first turn in window 2026-10-29T07:14:51.954Z 16.2 min
  input_tokens 23242101
  cached_input_tokens 22952320
  output_tokens 75286
  reasoning_output_tokens 36662

operator turns
  2026-10-29T07:13:30.257Z 58.6 min, output A=69019 C=69904 B=75286
  total operator wait 58.6 min
