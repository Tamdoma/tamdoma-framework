chart local-landing-services - operator wait 58.6 min, operator turns 3; A=217194 (subagents 67443), B=259296 (subagents 127105), C=unmeasured output

window 2026-11-28T15:24:09.000Z to 2026-11-28T15:49:20.000Z, 2026-12-14T08:22:00.000Z to 2026-12-14T08:50:43.000Z, 2026-12-14T17:25:07.000Z to 2026-12-14T17:29:57.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/8a3a5658-092e-4f7d-8cea-9d2b5e572cbf.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e2de4912-415d-4cb4-aba2-d33e842fbae4.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f0d283d9-9925-489f-9bb8-0fc9601e506e.jsonl):
  models claude-opus-5-5
  effort medium, high
  turns 3
  calls 176
  average context per call 192339
  working minutes 58.6
  first turn in window 2026-11-28T15:23:53.655Z 25.2 min
  input_tokens 343
  output_tokens 149751
  cache_read_input_tokens 33138589
  cache_creation_input_tokens 712698
  subagents calls 7, input_tokens 14, output_tokens 67443, cache_read_input_tokens 85814, cache_creation_input_tokens 95864

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ae5f6ef8-63f6-4d00-86e2-330e51b0fdf2.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/65d857e8-7854-4c77-9b53-a3e244ac16e6.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e1faf5c7-beef-447b-b229-51c2f26872af.jsonl):
  models claude-fable-5-2
  effort medium
  turns 15
  calls 65
  average context per call 140888
  working minutes 22.6
  first turn in window 2026-11-28T15:30:46.810Z 1.9 min
  input_tokens 146
  output_tokens 132191
  cache_read_input_tokens 8578740
  cache_creation_input_tokens 578804
  subagents calls 92, input_tokens 184, output_tokens 127105, cache_read_input_tokens 4086628, cache_creation_input_tokens 751120
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ae5f6ef8-63f6-4d00-86e2-330e51b0fdf2.jsonl totalCostUSD 16.8645336 (whole-session figure; can include other charts)
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/65d857e8-7854-4c77-9b53-a3e244ac16e6.jsonl totalCostUSD 5.900179999999999 (whole-session figure; can include other charts)

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-28T15:23:53.655Z 25.2 min, output A=53252 B=52516
  2026-12-14T08:21:48.261Z 28.7 min, output A=79590 B=79675
  2026-12-14T17:24:54.930Z 4.7 min, output A=18841 B=0
  total operator wait 58.6 min
