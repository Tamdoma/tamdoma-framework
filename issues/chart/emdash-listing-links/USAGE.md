chart emdash-listing-links - operator wait 20.8 min, operator turns 1; A=64501 (subagents 0), B=24557 (subagents unmeasured) output

window 2026-12-14T18:54:22.000Z to 2026-12-14T19:15:07.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f0d283d9-9925-489f-9bb8-0fc9601e506e.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/8b2d4403-cbfe-4415-bf05-8c6a45117f5e.jsonl):
  models claude-opus-5-5
  effort medium
  turns 1
  calls 73
  average context per call 161391
  working minutes 20.8
  input_tokens 139
  output_tokens 64501
  cache_read_input_tokens 11611333
  cache_creation_input_tokens 170057
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-update-dropped-paths--/2026-12-14T18-49-22-124Z_dadd12a2-0527-44e5-a057-827e8132bfe7.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-14T18-55-06-642Z_3e77f757-c90d-4051-9569-d1ebf98ddae7.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-emdash-listing-links--/2026-12-14T19-09-39-306Z_31ae9c94-9d47-4c87-91ad-9a4f00261cdf.jsonl):
  models gpt-6.3-astra
  effort high
  turns 5
  calls 84
  average context per call 70812
  working minutes 12.2
  input_tokens 192606
  output_tokens 24557
  cache_read_input_tokens 5755605
  cache_creation_input_tokens 0
  reasoning_output_tokens 2271
  subagents unmeasured (pi)

operator turns
  2026-12-14T18:53:59.253Z 20.8 min, output A=65452 B=24557
  total operator wait 20.8 min
