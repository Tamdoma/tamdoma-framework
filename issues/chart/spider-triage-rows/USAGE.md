chart spider-triage-rows - operator wait 20.5 min, operator turns 4; A=69183, C=21360, B=8100 output

window 2026-10-21T12:03:04.000Z to 2026-10-21T12:13:58.000Z, 2026-10-21T13:27:14.000Z to 2026-10-21T13:42:48.000Z, 2026-10-21T13:51:09.000Z to 2026-10-21T13:51:50.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 0daf9dfb-cbe5-4f53-8cae-19ca54b6fc65 + 4eb938ea-18f4-4289-a7f4-25e8d521e006):
  models claude-opus-5-5
  effort high
  turns 4
  calls 72
  average context per call 138180
  working minutes 20.5
  first turn in window 2026-10-21T12:02:32.842Z 10.9 min
  input_tokens 140
  output_tokens 69183
  cache_read_input_tokens 9787333
  cache_creation_input_tokens 161496

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-21T12-03-12-307Z_01a15e58-1133-75c4-9d55-7734fb6c64ab.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-21T13-27-59-588Z_01a15ea5-b163-73ca-9cdb-488ca64602f5.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 3
  calls 34
  average context per call 34085
  working minutes 7.4
  first turn in window 2026-10-21T12:04:00.749Z 3.1 min
  input_tokens 99819
  output_tokens 21360
  cache_read_input_tokens 1059060
  cache_creation_input_tokens 0
  reasoning_output_tokens 9844

seat B (harness codex, sessions 01a15e58-02d3-7c81-86f4-f28d2a0fb6a4 + 01a15ea5-a121-75a2-a47e-7c618000d40e):
  models gpt-6.1-sol
  effort medium
  turns 3
  calls 24
  average context per call 59348
  working minutes 4.7
  first turn in window 2026-10-21T12:03:59.940Z 2.4 min
  input_tokens 1424354
  cached_input_tokens 1277312
  output_tokens 8100
  reasoning_output_tokens 1002

operator turns
  2026-10-21T12:02:32.842Z 10.9 min, output A=38210 C=12797 B=5371
  2026-10-21T13:26:45.815Z 3.5 min, output A=18758 C=0 B=0
  2026-10-21T13:37:19.778Z 5.5 min, output A=12379 C=8563 B=2729
  2026-10-21T13:51:03.239Z 0.6 min, output A=3741 C=0 B=0
  total operator wait 20.5 min
