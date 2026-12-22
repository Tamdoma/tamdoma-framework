chart scalar-claim-order - operator wait 29.1 min, operator turns 1; A=71772 (subagents 0), B=40651 (subagents unmeasured) output

window 2026-12-19T08:41:44.000Z to 2026-12-19T09:11:00.461Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/be1c9a5a-5b33-4190-bf0e-a4f43e023a69.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 56
  average context per call 256598
  working minutes 29.1
  first turn in window 2026-12-19T08:40:09.835Z 29.1 min
  input_tokens 105
  output_tokens 71772
  cache_read_input_tokens 14243051
  cache_creation_input_tokens 126331
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/be1c9a5a-5b33-4190-bf0e-a4f43e023a69.jsonl totalCostUSD 2.3284019999999996 (whole-session figure; can include other charts)

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-19T08-42-09-508Z_62b95090-e977-441b-8cfc-90ab201ccecb.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-19T09-01-24-044Z_5f68f1f7-4751-406d-b9b9-cc313bbc8c19.jsonl):
  models gpt-6.3-astra
  effort high
  turns 5
  calls 119
  average context per call 87304
  working minutes 19.1
  first turn in window 2026-12-19T08:42:10.502Z 2.4 min
  input_tokens 260139
  output_tokens 40651
  cache_read_input_tokens 10129047
  cache_creation_input_tokens 0
  reasoning_output_tokens 4318
  subagents unmeasured (pi)

operator turns
  2026-12-19T08:40:09.835Z 29.1 min, output A=71772 B=40651
  total operator wait 29.1 min
