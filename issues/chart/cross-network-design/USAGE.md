chart cross-network-design - operator wait 12.4 min, operator turns 1; A=45929, B=10626 output

window 2026-11-08T17:00:10.000Z to 2026-11-08T17:12:36.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c10953e6-6d6f-4363-b1e2-55fdfeffa607.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 54
  average context per call 138025
  working minutes 12.4
  first turn in window 2026-11-08T16:59:56.247Z 12.4 min
  input_tokens 105
  output_tokens 45929
  cache_read_input_tokens 7334901
  cache_creation_input_tokens 118342

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/08/rollout-2026-11-08T18-01-05-01a1bc1b-4423-7b63-bf7c-27fd55c8dd60.jsonl):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 27
  average context per call 65179
  working minutes 6.1
  first turn in window 2026-11-08T17:01:06.104Z 3.1 min
  input_tokens 1759845
  cached_input_tokens 1683968
  output_tokens 10626
  reasoning_output_tokens 3348

operator turns
  2026-11-08T16:59:56.247Z 12.4 min, output A=45929 B=10626
  total operator wait 12.4 min
