chart legacy-ledger-drip - operator wait 46.5 min, operator turns 8; A=160187 (subagents 36522), B=25658 (subagents unmeasured) output

window 2026-12-21T12:45:17.000Z to 2026-12-21T12:58:54.000Z, 2026-12-21T17:56:26.000Z to 2026-12-21T18:12:28.000Z, 2026-12-24T17:27:00.000Z to 2026-12-24T17:31:22.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/33de7286-efda-4072-acfc-b1da90be01fe.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1f295117-af46-4636-affb-a5992fe2032e.jsonl):
  models claude-opus-5-5, claude-opus-5-6
  effort high
  turns 6
  calls 166
  average context per call 168149
  working minutes 46.5
  first turn in window 2026-12-21T12:45:04.086Z 13.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 326
  output_tokens 123665
  cache_read_input_tokens 27508521
  cache_creation_input_tokens 403845
  subagents calls 26, input_tokens 54, output_tokens 36522, cache_read_input_tokens 2215394, cache_creation_input_tokens 180817

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-21T12-46-28-888Z_1431852d-7944-4cb4-bd97-dc518cef352b.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-21T17-59-52-216Z_a54e7480-700c-44e3-805e-2da94ffa28f5.jsonl):
  models gpt-6.3-astra
  effort high
  turns 7
  calls 89
  average context per call 68549
  working minutes 13.4
  first turn in window 2026-12-21T12:46:30.884Z 3.2 min
  input_tokens 214402
  output_tokens 25658
  cache_read_input_tokens 5886447
  cache_creation_input_tokens 0
  reasoning_output_tokens 1534
  subagents unmeasured (pi)

operator turns
  2026-12-21T12:45:04.086Z 13.6 min, output A=0 B=0
  2026-12-21T12:45:04.086Z 13.6 min, output A=76806 B=17220
  2026-12-21T17:55:51.310Z 2.7 min, output A=16121 B=0
  2026-12-21T17:59:26.012Z 13.0 min, output A=32331 B=7793
  2026-12-24T17:25:26.519Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0
  2026-12-24T17:27:00.010Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0
  2026-12-24T17:27:31.753Z 0.1 min, output A=632 B=0
  2026-12-24T17:27:38.322Z 3.3 min, output A=1910 B=645
  total operator wait 46.5 min
