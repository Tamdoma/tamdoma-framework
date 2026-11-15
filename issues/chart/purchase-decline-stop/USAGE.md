chart purchase-decline-stop - operator wait 22.1 min, operator turns 2; A=77772, B=17204, C=32066, D=37788 output

window 2026-11-13T22:00:01.000Z to 2026-11-13T22:08:13.000Z, 2026-11-14T10:48:10.000Z to 2026-11-14T11:02:30.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/9f9f1e56-ddb2-43a8-9c20-9a828c6a7f22.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e70d14f6-0d93-402c-a0c8-e6bad854c203.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 82
  average context per call 159841
  working minutes 22.1
  first turn in window 2026-11-13T21:59:33.958Z 8.2 min
  input_tokens 176
  output_tokens 77772
  cache_read_input_tokens 12874667
  cache_creation_input_tokens 232135

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/13/rollout-2026-11-13T23-01-53-01a1d6ee-7381-7b82-9778-a3e6fa38e323.jsonl + /home/ivan/.codex/sessions/2026/11/14/rollout-2026-11-14T11-49-36-01a1d9ad-4fcb-7f00-8254-614651801de4.jsonl):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 42
  average context per call 70668
  working minutes 8.8
  first turn in window 2026-11-13T22:01:54.119Z 4.2 min
  input_tokens 2968064
  cached_input_tokens 2794112
  output_tokens 17204
  reasoning_output_tokens 4317

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-13T22-01-54-666Z_93cf0d4e-28a0-4afb-9677-0dcf2d56973e.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-14T10-49-36-852Z_736837d8-b6c2-4316-a096-24131cf31e88.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 4
  calls 49
  average context per call 46949
  working minutes 8.4
  first turn in window 2026-11-13T22:01:55.761Z 2.9 min
  input_tokens 135059
  output_tokens 32066
  cache_read_input_tokens 2165440
  cache_creation_input_tokens 0
  reasoning_output_tokens 15511

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c9fadec9-e706-478a-9520-45396755b11b.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/d3822409-70aa-49dc-ae37-c59c104a8e1c.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 32
  average context per call 96418
  working minutes 8.4
  first turn in window 2026-11-13T22:01:57.957Z 3.9 min
  input_tokens 64
  output_tokens 37788
  cache_read_input_tokens 2884745
  cache_creation_input_tokens 200574
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c9fadec9-e706-478a-9520-45396755b11b.jsonl totalCostUSD 2.4661594000000004 (whole-session figure; can include other charts)

operator turns
  2026-11-13T21:59:33.958Z 8.2 min, output A=27099 B=7970 C=10224 D=14678
  2026-11-14T10:47:57.284Z 13.9 min, output A=52488 B=9234 C=21842 D=23110
  total operator wait 22.1 min
