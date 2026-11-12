chart review-metadata-suffix - operator wait 30.2 min, operator turns 1; A=75929, B=40280 output

window 2026-11-11T17:49:05.000Z to 2026-11-11T18:19:40.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/94fde6b2-3f4d-4b3f-896f-f21e7efe4892.jsonl):
  models claude-fable-5-2
  effort high
  turns 1
  calls 56
  average context per call 168672
  working minutes 30.2
  first turn in window 2026-11-11T17:48:28.788Z 30.2 min (opening reply was split across turns; not the whole map cost)
  input_tokens 111
  output_tokens 75929
  cache_read_input_tokens 9176720
  cache_creation_input_tokens 268781

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/11/rollout-2026-11-11T18-50-29-01a1cbbb-9234-7e61-9dd0-3b4586d6d51b.jsonl):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 52
  average context per call 149241
  working minutes 18.6
  first turn in window 2026-11-11T17:50:30.329Z 10.6 min
  input_tokens 7760557
  cached_input_tokens 7537152
  output_tokens 40280
  reasoning_output_tokens 12788

operator turns
  2026-11-11T17:48:28.788Z 30.2 min, output A=75929 B=40280
  total operator wait 30.2 min
