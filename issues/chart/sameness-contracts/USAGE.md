chart sameness-contracts - operator wait 32.7 min, operator turns 4; A=77561, B=25905, C=unmeasured, D=unmeasured output

window 2026-11-02T20:51:08.000Z to 2026-11-02T21:26:31.000Z, 2026-11-02T23:37:55.000Z to 2026-11-02T23:40:57.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 3a192239-e73c-469f-8ff8-04250711d16d):
  models claude-opus-5-5
  effort high
  turns 3
  calls 69
  average context per call 154830
  working minutes 32.7
  first turn in window 2026-11-02T20:50:52.067Z 29.5 min
  input_tokens 133
  output_tokens 77561
  cache_read_input_tokens 10436979
  cache_creation_input_tokens 246170
  session 3a192239-e73c-469f-8ff8-04250711d16d totalCostUSD 5.7030975900000005 (whole-session figure; can include other charts)

seat B (harness codex, sessions 01a19e08-0b59-7d22-bc8e-83873d514be5):
  models gpt-6.1-sol
  effort high
  turns 3
  calls 41
  average context per call 108611
  working minutes 10.4
  first turn in window 2026-11-02T20:54:08.720Z 6.1 min
  input_tokens 4453044
  cached_input_tokens 4312320
  output_tokens 25905
  reasoning_output_tokens 7325

seat C: usage unmeasured (/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-02T20-51-33-625Z_01a19e08-1a79-77f9-9a82-f337a00f0e33.jsonl: field message.usage.reasoning missing)
seat D: usage unmeasured (unknown harness agy)

operator turns
  2026-11-02T20:50:52.067Z 29.5 min, output A=57068 B=25905
  2026-11-02T21:25:53.916Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0
  2026-11-02T21:26:14.567Z 0.3 min, output A=1727 B=0
  2026-11-02T23:37:44.346Z 2.9 min, output A=18766 B=0
  total operator wait 32.7 min
