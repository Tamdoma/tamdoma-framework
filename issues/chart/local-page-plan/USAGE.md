chart local-page-plan - operator wait 37.8 min, operator turns 1; A=147795, B=78637, D=32559, C=unmeasured output

window 2026-11-19T01:55:17.000Z to 2026-11-19T02:33:05.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fe93ff86-7187-4923-8337-6240e5a1c309.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 111
  average context per call 189561
  working minutes 37.8
  first turn in window 2026-11-19T01:54:37.275Z 37.8 min (opening reply was split across turns; not the whole map cost)
  input_tokens 225
  output_tokens 147795
  cache_read_input_tokens 20576205
  cache_creation_input_tokens 464870

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1655a7e6-f8e2-4401-8b56-a9d62a32efa0.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 41
  average context per call 166891
  working minutes 13.9
  first turn in window 2026-11-19T01:56:16.210Z 7.2 min
  input_tokens 84
  output_tokens 78637
  cache_read_input_tokens 6508811
  cache_creation_input_tokens 333627

seat D (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-19T01-56-19-052Z_5c670f53-264c-49e8-9180-ebd68417979b.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 5
  calls 45
  average context per call 80225
  working minutes 9.8
  first turn in window 2026-11-19T01:56:20.362Z 2.6 min
  input_tokens 116794
  output_tokens 32559
  cache_read_input_tokens 3493348
  cache_creation_input_tokens 0
  reasoning_output_tokens 14291

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-19T01:54:37.275Z 37.8 min, output A=148404 B=78637 D=32559
  total operator wait 37.8 min
