chart form-delivery - operator wait 70.9 min, operator turns 2; A=238281, B=51818, C=95614, D=118672 output

window 2026-11-12T10:27:09.000Z to 2026-11-12T10:48:02.000Z, 2026-11-12T20:46:46.000Z to 2026-11-12T21:36:57.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/79cf386a-b1cd-4f04-ab64-ea8db09fa08c.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/541c57df-23f0-4b2f-a0b9-3496fca96c0c.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 254
  average context per call 177411
  working minutes 70.9
  first turn in window 2026-11-12T10:23:24.628Z 20.9 min (opening reply was split across turns; not the whole map cost)
  input_tokens 506
  output_tokens 238281
  cache_read_input_tokens 44500271
  cache_creation_input_tokens 561677

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/12/rollout-2026-11-12T11-28-22-01a1cf4d-2925-7750-bd3e-93a829f239b5.jsonl + /home/ivan/.codex/sessions/2026/11/12/rollout-2026-11-12T21-55-15-01a1d18b-14a1-74b3-8173-b77c6ea3f477.jsonl):
  models gpt-6.1-sol
  effort high
  turns 10
  calls 94
  average context per call 125282
  working minutes 23.9
  first turn in window 2026-11-12T10:28:23.182Z 2.3 min
  input_tokens 11776552
  cached_input_tokens 11465728
  output_tokens 51818
  reasoning_output_tokens 20135

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-12T10-28-23-426Z_3e08f2e6-45e1-4238-b0e9-d4a257642853.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-12T20-55-15-899Z_316bd326-4640-46bc-a934-185e4754c3f9.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 10
  calls 120
  average context per call 96950
  working minutes 30.1
  first turn in window 2026-11-12T10:28:24.932Z 2.1 min
  input_tokens 281578
  output_tokens 95614
  cache_read_input_tokens 11352428
  cache_creation_input_tokens 0
  reasoning_output_tokens 51978

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/564b9955-a9f8-4fac-948b-8d0e0c934218.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/d056205f-3048-415b-8b30-d4e6bb46c91c.jsonl):
  models claude-fable-5-2
  effort medium
  turns 10
  calls 98
  average context per call 160465
  working minutes 21.4
  first turn in window 2026-11-12T10:28:25.762Z 2.6 min
  input_tokens 202
  output_tokens 118672
  cache_read_input_tokens 15341287
  cache_creation_input_tokens 384093
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/564b9955-a9f8-4fac-948b-8d0e0c934218.jsonl totalCostUSD 4.9609963 (whole-session figure; can include other charts)

operator turns
  2026-11-12T10:23:24.628Z 20.9 min, output A=70003 B=20942 C=29996 D=41402
  2026-11-12T20:46:10.956Z 50.0 min, output A=169085 B=30876 C=65618 D=77270
  total operator wait 70.9 min
