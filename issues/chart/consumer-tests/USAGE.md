chart consumer-tests - operator wait 15.0 min, operator turns 1; A=88478 (subagents 33305), B=8987 (subagents unmeasured) output

window 2026-12-10T20:29:12.000Z to 2026-12-10T20:29:12.000Z, 2026-12-13T08:45:46.000Z to 2026-12-13T09:00:54.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/17d186b4-77cb-40c2-9029-6034ebe2724c.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/49dfefe1-7082-4a29-b064-608ab13f1b77.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 65
  average context per call 166224
  working minutes 15.0
  input_tokens 127
  output_tokens 55173
  cache_read_input_tokens 10673507
  cache_creation_input_tokens 130921
  subagents calls 8, input_tokens 16, output_tokens 33305, cache_read_input_tokens 421077, cache_creation_input_tokens 89877

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-13T08-39-32-499Z_d28baaf6-0fa7-43f0-9b20-00a88f30d910.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-13T08-54-14-116Z_bde0b193-ccef-452e-9d9f-6081780b0408.jsonl):
  models gpt-6.3-astra
  effort high
  turns 1
  calls 27
  average context per call 55268
  working minutes 4.7
  input_tokens 71682
  output_tokens 8987
  cache_read_input_tokens 1420544
  cache_creation_input_tokens 0
  reasoning_output_tokens 881
  subagents unmeasured (pi)

operator turns
  2026-12-13T08:45:22.808Z 15.0 min, output A=55173 B=8987
  total operator wait 15.0 min
