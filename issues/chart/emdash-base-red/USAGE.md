chart emdash-base-red - operator wait 14.8 min, operator turns 1; A=37587, B=11360 output

window 2026-10-27T16:15:39.000Z to 2026-10-27T16:30:33.000Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 69b6035c-9fff-4715-867c-95f1019a9cdc):
  models claude-opus-5-5
  effort high
  turns 1
  calls 42
  average context per call 166852
  working minutes 14.8
  first turn in window 2026-10-27T16:15:09.105Z 14.8 min (opening reply was split across turns; not the whole map cost)
  input_tokens 84
  output_tokens 37587
  cache_read_input_tokens 6854662
  cache_creation_input_tokens 153050

seat B (harness codex, sessions 01a17e27-56ee-7920-99f7-085100df5bde):
  models gpt-6.1-sol
  effort high
  turns 3
  calls 20
  average context per call 64715
  working minutes 6.1
  first turn in window 2026-10-27T16:19:04.690Z 3.3 min
  input_tokens 1294296
  cached_input_tokens 1221120
  output_tokens 11360
  reasoning_output_tokens 3381

operator turns
  2026-10-27T16:15:09.105Z 14.8 min, output A=37587 B=11360
  total operator wait 14.8 min
