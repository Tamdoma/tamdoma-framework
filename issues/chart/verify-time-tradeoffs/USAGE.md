chart verify-time-tradeoffs - operator wait 10.2 min, operator turns 1; A=24985, B=5702, C=20100 output

window 2026-10-28T07:47:39.000Z to 2026-10-28T07:58:03.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 47617a36-6510-434f-b514-956442509acb):
  models claude-opus-5-5
  effort high
  turns 1
  calls 18
  average context per call 313546
  working minutes 10.2
  first turn in window 2026-10-28T07:46:44.571Z 10.2 min
  input_tokens 36
  output_tokens 24985
  cache_read_input_tokens 5606356
  cache_creation_input_tokens 37438

seat B (harness codex, sessions 01a1817a-a544-7c71-811d-a93773b3da3a):
  models gpt-6.1-sol
  effort high
  turns 2
  calls unavailable
  working minutes 3.9
  first turn in window 2026-10-28T07:49:09.221Z 2.6 min
  input_tokens 446313
  cached_input_tokens 403072
  output_tokens 5702
  reasoning_output_tokens 3129

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-28T07-47-44-944Z_01a1817a-b4b0-72a5-88d8-f3780f90984b.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 2
  calls 15
  average context per call 30807
  working minutes 5.4
  first turn in window 2026-10-28T07:49:09.832Z 3.6 min
  input_tokens 52417
  output_tokens 20100
  cache_read_input_tokens 409688
  cache_creation_input_tokens 0
  reasoning_output_tokens 15116

seat B: usage unmeasured (rollout-*-none.jsonl: 0 matches under /home/ivan/.codex/sessions)

operator turns
  2026-10-28T07:46:44.571Z 10.2 min, output A=24985 B=5702 C=20100
  total operator wait 10.2 min
