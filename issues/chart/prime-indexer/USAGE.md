chart prime-indexer - operator wait 28.4 min, operator turns 3; A=93903 (subagents 0), B=13327 (subagents unmeasured), C=21058 (subagents 0) output

window 2026-12-10T20:32:01.000Z to 2026-12-10T20:41:42.000Z, 2026-12-13T08:36:18.000Z to 2026-12-13T08:44:55.000Z, 2026-12-14T08:10:26.000Z to 2026-12-14T08:20:38.053Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e6558fbe-6ff4-4907-a781-b426f0dc235b.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4517097f-3e99-4975-b41a-2246d33db74c.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/679a2c13-7b11-4ade-ba45-283b625dc518.jsonl):
  models claude-opus-5-5
  effort high, medium
  turns 3
  calls 91
  average context per call 176528
  working minutes 28.4
  first turn in window 2026-12-10T20:31:53.336Z 9.7 min (opening reply was split across turns; not the whole map cost)
  input_tokens 185
  output_tokens 93903
  cache_read_input_tokens 15698592
  cache_creation_input_tokens 365272
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-pr-blueprint-skills--/2026-12-13T08-23-29-304Z_da64dae7-f971-4127-be69-3c68e7f5ca90.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-13T08-39-32-499Z_d28baaf6-0fa7-43f0-9b20-00a88f30d910.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-14T08-13-27-377Z_d6f26788-22bb-4884-9615-1884bba3b909.jsonl):
  models gpt-6.3-astra
  effort high
  turns 3
  calls unavailable
  working minutes 8.1
  input_tokens 171298
  output_tokens 13327
  cache_read_input_tokens 1829965
  cache_creation_input_tokens 0
  reasoning_output_tokens 928
  subagents unmeasured (pi)

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5dce9dee-1eb5-49ad-b2ea-0df47d254603.jsonl):
  models claude-fable-5-2
  effort medium
  turns 2
  calls 16
  average context per call 110956
  working minutes 3.8
  first turn in window 2026-12-10T20:33:39.143Z 2.8 min
  input_tokens 32
  output_tokens 21058
  cache_read_input_tokens 1667039
  cache_creation_input_tokens 108220
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5dce9dee-1eb5-49ad-b2ea-0df47d254603.jsonl totalCostUSD 2.9563191 (whole-session figure; can include other charts)

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-10T20:31:53.336Z 9.7 min, output A=26368 B=0 C=21058
  2026-12-13T08:36:09.691Z 8.6 min, output A=34409 B=5393 C=0
  2026-12-14T08:10:02.040Z 10.1 min, output A=35760 B=7934 C=0
  total operator wait 28.4 min
