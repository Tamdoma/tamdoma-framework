chart render-coverage-truth - operator wait 26.9 min, operator turns 1; A=59445, B=13179, D=112770 output

window 2026-11-20T18:48:25.000Z to 2026-11-20T19:15:26.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e0b8f4d4-c07a-4240-943b-290257fd1a60.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 69
  average context per call 185305
  working minutes 26.9
  first turn in window 2026-11-20T18:47:39.949Z 26.9 min
  input_tokens 146
  output_tokens 59445
  cache_read_input_tokens 12653942
  cache_creation_input_tokens 131966

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/20/rollout-2026-11-20T19-49-47-01a1fa4b-1846-7131-b4da-57b453533a03.jsonl):
  models gpt-6.2-astra
  effort high
  turns 4
  calls 36
  average context per call 84400
  working minutes 6.3
  first turn in window 2026-11-20T18:49:47.975Z 3.8 min
  input_tokens 3038393
  cached_input_tokens 2932992
  output_tokens 13179
  reasoning_output_tokens 2189

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1ea88333-95fb-4daa-8d8e-a95f0dad51f2.jsonl):
  models claude-fable-5-2
  effort high
  turns 4
  calls 66
  average context per call 175175
  working minutes 19.6
  first turn in window 2026-11-20T18:49:48.896Z 12.3 min (opening reply was split across turns; not the whole map cost)
  input_tokens 129
  output_tokens 112770
  cache_read_input_tokens 11215311
  cache_creation_input_tokens 346111

operator turns
  2026-11-20T18:47:39.949Z 26.9 min, output A=59445 B=13179 D=112770
  total operator wait 26.9 min
