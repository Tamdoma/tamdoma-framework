chart link-final-url - operator wait 26.2 min, operator turns 2; A=84954, B=25236, C=26746, D=38950 output

window 2026-11-12T17:11:59.000Z to 2026-11-12T17:36:33.000Z, 2026-11-12T22:30:26.000Z to 2026-11-12T22:32:03.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b83a62ad-45f9-4721-bd82-249b4dd352c1.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/9750b586-a35e-416d-84a5-da0ebf46f509.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 102
  average context per call 168863
  working minutes 26.2
  first turn in window 2026-11-12T17:11:29.360Z 24.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 211
  output_tokens 84954
  cache_read_input_tokens 16997971
  cache_creation_input_tokens 225885

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/12/rollout-2026-11-12T18-13-00-01a1d0bf-9ccb-7bf0-9bcf-637bd0132f1f.jsonl):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 49
  average context per call 145193
  working minutes 12.9
  first turn in window 2026-11-12T17:13:01.042Z 6.1 min
  input_tokens 7114441
  cached_input_tokens 6924544
  output_tokens 25236
  reasoning_output_tokens 8067

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-12T17-13-01-323Z_b5a6debd-388a-4cba-ab75-b64a61e7b556.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 4
  calls 40
  average context per call 63451
  working minutes 8.0
  first turn in window 2026-11-12T17:13:02.194Z 2.7 min
  input_tokens 98202
  output_tokens 26746
  cache_read_input_tokens 2439852
  cache_creation_input_tokens 0
  reasoning_output_tokens 12192

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5c851d69-ddb9-4a46-9542-00babc917910.jsonl):
  models claude-fable-5-2
  effort medium
  turns 6
  calls 34
  average context per call 115430
  working minutes 8.6
  first turn in window 2026-11-12T17:13:03.942Z 1.8 min
  input_tokens 75
  output_tokens 38950
  cache_read_input_tokens 3794027
  cache_creation_input_tokens 130530
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5c851d69-ddb9-4a46-9542-00babc917910.jsonl totalCostUSD 7.544724099999999 (whole-session figure; can include other charts)

operator turns
  2026-11-12T17:11:29.360Z 24.6 min, output A=78623 B=25236 C=26746 D=38950
  2026-11-12T22:30:00.750Z 1.6 min, output A=7369 B=0 C=0 D=0
  total operator wait 26.2 min
