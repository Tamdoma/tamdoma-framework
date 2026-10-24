chart business-write-orchestrator - operator wait 19.0 min, operator turns 1; A=49090, C=26821, B=8384 output

window 2026-10-21T09:08:47.000Z to 2026-10-21T09:28:05.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 12053168-b028-45ed-a672-837b6b1d88f5):
  models claude-opus-5-5
  effort high
  turns 1
  calls 46
  average context per call 147916
  working minutes 19.0
  first turn in window 2026-10-21T09:08:22.143Z 19.0 min
  input_tokens 86
  output_tokens 49090
  cache_read_input_tokens 6694168
  cache_creation_input_tokens 109866

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-21T09-09-00-494Z_01a15db8-95cd-76d5-b536-fc9bf802f750.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 4
  calls 40
  average context per call 102588
  working minutes 10.3
  first turn in window 2026-10-21T09:10:19.272Z 3.3 min
  input_tokens 138563
  output_tokens 26821
  cache_read_input_tokens 3964972
  cache_creation_input_tokens 0
  reasoning_output_tokens 12231

seat B (harness codex, sessions 01a15db8-8a2f-7551-96f5-27342173dfe0):
  models gpt-6.1-sol
  effort medium
  turns 4
  calls 27
  average context per call 69847
  working minutes 4.8
  first turn in window 2026-10-21T09:10:18.564Z 2.2 min
  input_tokens 1885871
  cached_input_tokens 1792256
  output_tokens 8384
  reasoning_output_tokens 694

operator turns
  2026-10-21T09:08:22.143Z 19.0 min, output A=49090 C=26821 B=8384
  total operator wait 19.0 min
