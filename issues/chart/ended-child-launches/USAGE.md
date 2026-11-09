chart ended-child-launches - operator wait 5.6 min, operator turns 1; A=17983, B=34840 output

window 2026-11-08T12:22:56.000Z to 2026-11-08T12:49:01.000Z, 2026-11-08T18:48:00.000Z to 2026-11-08T18:53:39.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/9ec3624e-6304-4398-8531-ad1ab6ec68b6.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls unavailable
  working minutes 5.6
  first turn in window 2026-11-08T18:47:50.391Z 5.6 min
  input_tokens 63
  output_tokens 17983
  cache_read_input_tokens 3629114
  cache_creation_input_tokens 71324

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/08/rollout-2026-11-08T13-23-54-01a1bb1d-7e85-7642-b047-4c64628daf2f.jsonl + /home/ivan/.codex/sessions/2026/11/08/rollout-2026-11-08T19-50-58-01a1bc7f-dd58-7cb3-9d73-0f5b7dde9a76.jsonl):
  models gpt-6.1-sol
  effort high
  turns 5
  calls 57
  average context per call 115564
  working minutes 18.0
  first turn in window 2026-11-08T12:23:54.871Z 1.6 min
  input_tokens 6587133
  cached_input_tokens 6288000
  output_tokens 34840
  reasoning_output_tokens 8929

seat A: usage unmeasured (/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/d577da64-91b0-478d-a9ff-09e97da0f445.jsonl: session file missing)

operator turns
  2026-11-08T18:47:50.391Z 5.6 min, output A=17983 B=4073
  total operator wait 5.6 min
