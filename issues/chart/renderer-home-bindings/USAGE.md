chart renderer-home-bindings - operator wait 15.3 min, operator turns 1; A=21376, B=17538, C=42178 output

window 2026-11-04T13:50:08.000Z to 2026-11-04T14:05:35.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 18bc70d0-f2b3-4e27-9814-97336048e14f):
  models claude-opus-5-5
  effort high
  turns 1
  calls 10
  average context per call 268154
  working minutes 15.3
  first turn in window 2026-11-04T11:55:24.105Z 15.3 min (opening reply was split across turns; not the whole map cost)
  input_tokens 28
  output_tokens 21376
  cache_read_input_tokens 2592696
  cache_creation_input_tokens 88818

seat B (harness codex, sessions 01a1a6d1-080f-7802-8e26-29c95cd52480):
  models gpt-6.1-sol
  effort high
  turns 3
  calls 29
  average context per call 72755
  working minutes 10.2
  first turn in window 2026-11-04T13:50:08.323Z 3.5 min
  input_tokens 2109888
  cached_input_tokens 2020096
  output_tokens 17538
  reasoning_output_tokens 6205

seat C (harness claude, sessions 917ed462-7b49-44b5-af0a-24dad2ee9ef9):
  models claude-fable-5-1
  effort high
  turns 3
  calls 34
  average context per call 136536
  working minutes 10.0
  first turn in window 2026-11-04T13:50:08.564Z 5.4 min
  input_tokens 998
  output_tokens 42178
  cache_read_input_tokens 4514406
  cache_creation_input_tokens 126826

operator turns
  2026-11-04T11:55:24.105Z 15.3 min, output A=21376 B=17538 C=42178
  total operator wait 15.3 min
