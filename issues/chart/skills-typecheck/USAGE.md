chart skills-typecheck - operator wait 62.0 min, operator turns 2; A=121258, B=48537, C=92273, D=84720 output

window 2026-11-14T00:00:42.000Z to 2026-11-14T00:15:38.000Z, 2026-11-14T09:10:20.000Z to 2026-11-14T09:57:29.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f26be65d-2120-40eb-9ef2-bdcdb0de89c0.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/478f7235-ddb8-4469-9ed5-be603a78e03e.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 128
  average context per call 152490
  working minutes 62.0
  first turn in window 2026-11-14T00:00:13.167Z 14.9 min
  input_tokens 273
  output_tokens 121258
  cache_read_input_tokens 19168108
  cache_creation_input_tokens 350315

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/14/rollout-2026-11-14T01-01-53-01a1d75c-4f05-7a21-a398-48c3333809b8.jsonl + /home/ivan/.codex/sessions/2026/11/14/rollout-2026-11-14T10-13-42-01a1d955-839b-7b51-b626-7664706869ee.jsonl):
  models gpt-6.1-sol
  effort high
  turns 6
  calls 64
  average context per call 91746
  working minutes 21.0
  first turn in window 2026-11-14T00:01:53.612Z 7.4 min
  input_tokens 5871748
  cached_input_tokens 5670144
  output_tokens 48537
  reasoning_output_tokens 18599

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-14T00-01-53-905Z_9e380c82-89e2-4e76-aa42-5407cc0af6f1.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-14T09-13-42-967Z_a3aee28a-78da-422c-8f1e-71d02ea1aa80.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 6
  calls 119
  average context per call 88662
  working minutes 40.6
  first turn in window 2026-11-14T00:01:54.799Z 11.8 min
  input_tokens 279934
  output_tokens 92273
  cache_read_input_tokens 10270852
  cache_creation_input_tokens 0
  reasoning_output_tokens 40527

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/9ff6eee4-bc07-4b0b-94c5-93ded7496091.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bb481f3d-4ac2-4e8b-8e7e-0e2023f7e582.jsonl):
  models claude-fable-5-2
  effort medium
  turns 6
  calls 60
  average context per call 115546
  working minutes 19.6
  first turn in window 2026-11-14T00:01:56.259Z 6.5 min
  input_tokens 123
  output_tokens 84720
  cache_read_input_tokens 6675747
  cache_creation_input_tokens 256874
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/9ff6eee4-bc07-4b0b-94c5-93ded7496091.jsonl totalCostUSD 2.819735 (whole-session figure; can include other charts)

operator turns
  2026-11-14T00:00:13.167Z 14.9 min, output A=27192 B=15896 C=26816 D=26174
  2026-11-14T09:09:43.893Z 47.1 min, output A=95920 B=32641 C=65457 D=58546
  total operator wait 62.0 min
