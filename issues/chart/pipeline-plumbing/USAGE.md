chart pipeline-plumbing - operator wait 34.5 min, operator turns 1; A=50529, C=25911, B=33886 output

window 2026-10-28T22:04:31.000Z to 2026-10-28T22:39:15.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions db276aa6-045c-47f3-b845-d0b785cac07d):
  models claude-opus-5-5
  effort high
  turns 1
  calls 31
  average context per call 176461
  working minutes 34.5
  first turn in window 2026-10-28T22:04:15.066Z 34.5 min
  input_tokens 58
  output_tokens 50529
  cache_read_input_tokens 5347050
  cache_creation_input_tokens 123177

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-28T22-04-41-822Z_01a1848b-43de-744d-8956-e5262976126e.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 4
  calls 42
  average context per call 59352
  working minutes 25.9
  first turn in window 2026-10-28T22:05:51.868Z 11.9 min
  input_tokens 87381
  output_tokens 25911
  cache_read_input_tokens 2405396
  cache_creation_input_tokens 0
  reasoning_output_tokens 7915

seat B (harness codex, sessions 01a1848b-34ac-7801-874f-2a69edf8a72c):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 51
  average context per call 105566
  working minutes 15.7
  first turn in window 2026-10-28T22:05:51.259Z 7.0 min
  input_tokens 5383858
  cached_input_tokens 5251584
  output_tokens 33886
  reasoning_output_tokens 12609

operator turns
  2026-10-28T22:04:15.066Z 34.5 min, output A=50529 C=25911 B=33886
  total operator wait 34.5 min
