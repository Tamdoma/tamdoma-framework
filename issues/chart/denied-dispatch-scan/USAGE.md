chart denied-dispatch-scan - operator wait 19.6 min, operator turns 2; A=59359, C=26301, B=7098 output

window 2026-10-21T08:56:31.000Z to 2026-10-21T09:07:28.000Z, 2026-10-21T13:17:11.000Z to 2026-10-21T13:26:02.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions a6c34eee-1c3a-4aa3-884c-1ff2c7c048a3 + 79bdccc2-9457-4997-8efb-da48005670ee):
  models claude-opus-5-5
  effort high
  turns 2
  calls 55
  average context per call 127040
  working minutes 19.6
  first turn in window 2026-10-21T08:56:13.224Z 10.9 min
  input_tokens 102
  output_tokens 59359
  cache_read_input_tokens 6849359
  cache_creation_input_tokens 137713

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-21T08-56-49-169Z_01a15dad-6d11-7349-9a9e-a8d1a10fdce7.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-21T13-17-21-537Z_01a15e9b-f501-76f8-9d57-16370502128b.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 3
  calls 36
  average context per call 47861
  working minutes 7.9
  first turn in window 2026-10-21T08:57:49.389Z 3.6 min
  input_tokens 147205
  output_tokens 26301
  cache_read_input_tokens 1575784
  cache_creation_input_tokens 0
  reasoning_output_tokens 12748

seat B (harness codex, sessions 01a15dad-5d80-7460-b523-3e425dc65170 + 01a15e9b-e532-77c0-b72b-0094067ef3e7):
  models gpt-6.1-sol
  effort medium
  turns 3
  calls 24
  average context per call 52823
  working minutes 4.0
  first turn in window 2026-10-21T08:57:48.781Z 1.9 min
  input_tokens 1267746
  cached_input_tokens 1142528
  output_tokens 7098
  reasoning_output_tokens 786

operator turns
  2026-10-21T08:56:13.224Z 10.9 min, output A=30686 C=18444 B=5599
  2026-10-21T13:16:27.618Z 8.7 min, output A=28673 C=7857 B=1499
  total operator wait 19.6 min
