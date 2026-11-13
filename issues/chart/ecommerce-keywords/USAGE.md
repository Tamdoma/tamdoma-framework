chart ecommerce-keywords - operator wait 33.9 min, operator turns 2; A=95109, B=17518, C=31135, D=36987 output

window 2026-11-12T19:04:47.000Z to 2026-11-12T19:36:13.000Z, 2026-11-12T22:50:41.000Z to 2026-11-12T22:53:22.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/63124f78-e326-4174-b5a8-424fbe4d66fe.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/29978516-4ea0-4c7b-ab62-22574d2fafdf.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 124
  average context per call 161998
  working minutes 33.9
  first turn in window 2026-11-12T19:04:14.395Z 31.4 min (opening reply was split across turns; not the whole map cost)
  input_tokens 247
  output_tokens 95109
  cache_read_input_tokens 19760316
  cache_creation_input_tokens 327250

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/12/rollout-2026-11-12T20-05-41-01a1d126-c4da-7130-b6be-1ded2ff0ca09.jsonl):
  models gpt-6.1-sol
  effort high
  turns 3
  calls 36
  average context per call 110971
  working minutes 9.8
  first turn in window 2026-11-12T19:05:41.540Z 5.7 min
  input_tokens 3994972
  cached_input_tokens 3855232
  output_tokens 17518
  reasoning_output_tokens 4320

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-12T19-05-41-828Z_5c8bd862-0f77-41a8-af56-13482bde59df.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 3
  calls 44
  average context per call 60961
  working minutes 17.4
  first turn in window 2026-11-12T19:05:44.508Z 5.5 min
  input_tokens 177453
  output_tokens 31135
  cache_read_input_tokens 2504816
  cache_creation_input_tokens 0
  reasoning_output_tokens 13710

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4d41153b-deb3-46cf-99ea-47e74d6a41dd.jsonl):
  models claude-fable-5-2
  effort medium
  turns 6
  calls 26
  average context per call 125201
  working minutes 6.9
  first turn in window 2026-11-12T19:05:45.686Z 1.5 min
  input_tokens 57
  output_tokens 36987
  cache_read_input_tokens 3104721
  cache_creation_input_tokens 150453
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4d41153b-deb3-46cf-99ea-47e74d6a41dd.jsonl totalCostUSD 9.1504291 (whole-session figure; can include other charts)

operator turns
  2026-11-12T19:04:14.395Z 31.4 min, output A=83154 B=17518 C=31135 D=36987
  2026-11-12T22:50:04.230Z 2.5 min, output A=12226 B=0 C=0 D=0
  total operator wait 33.9 min
