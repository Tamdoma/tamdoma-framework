chart rewrite-sibling-check - operator wait 56.0 min, operator turns 2; A=164281, B=53421, C=81564, D=92649 output

window 2026-11-13T23:51:18.000Z to 2026-11-13T23:59:50.000Z, 2026-11-14T09:58:46.000Z to 2026-11-14T10:46:26.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0f304888-0acd-47a5-a810-22821028661f.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0df6bf69-7b8b-4e08-8b15-668967179323.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 203
  average context per call 173816
  working minutes 56.0
  first turn in window 2026-11-13T23:50:48.685Z 8.5 min
  input_tokens 410
  output_tokens 164281
  cache_read_input_tokens 34745458
  cache_creation_input_tokens 538835

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/14/rollout-2026-11-14T00-52-13-01a1d753-7425-7341-8b26-b636edfb9d9f.jsonl + /home/ivan/.codex/sessions/2026/11/14/rollout-2026-11-14T11-01-03-01a1d980-dda2-7012-bc41-3bfd28c32bb4.jsonl):
  models gpt-6.1-sol
  effort high
  turns 9
  calls 88
  average context per call 120675
  working minutes 28.1
  first turn in window 2026-11-13T23:52:13.262Z 4.6 min
  input_tokens 10619374
  cached_input_tokens 10335616
  output_tokens 53421
  reasoning_output_tokens 20420

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-13T23-52-13-545Z_5779d2fb-36ba-4a98-8903-5ceda17ba1d6.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-14T10-01-04-024Z_c2694399-cb3f-48e7-a198-7f0770534ec4.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 9
  calls 135
  average context per call 139955
  working minutes 23.5
  first turn in window 2026-11-13T23:52:14.308Z 3.5 min
  input_tokens 367105
  output_tokens 81564
  cache_read_input_tokens 18526776
  cache_creation_input_tokens 0
  reasoning_output_tokens 40058

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/16f458c0-c00d-4b96-bea7-92d758b449af.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/eae47310-6cb6-437d-8a4e-1b8f10cdd6d8.jsonl):
  models claude-fable-5-2
  effort medium
  turns 11
  calls 78
  average context per call 147895
  working minutes 20.7
  first turn in window 2026-11-13T23:52:15.411Z 1.3 min
  input_tokens 166
  output_tokens 92649
  cache_read_input_tokens 11151137
  cache_creation_input_tokens 384497
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/16f458c0-c00d-4b96-bea7-92d758b449af.jsonl totalCostUSD 5.524476600000002 (whole-session figure; can include other charts)

operator turns
  2026-11-13T23:50:48.685Z 8.5 min, output A=35042 B=8524 C=11898 D=15884
  2026-11-14T09:58:18.259Z 47.5 min, output A=131444 B=44897 C=69666 D=76765
  total operator wait 56.0 min
