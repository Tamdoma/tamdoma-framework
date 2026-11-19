chart consumer-repo-runs - operator wait 39.2 min, operator turns 1; A=84933, B=17753, D=48763, E=28197, C=unmeasured output

window 2026-11-18T19:26:30.000Z to 2026-11-18T20:05:51.919Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ce194825-a07f-49b2-9f7c-0acfabc94890.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 81
  average context per call 174439
  working minutes 39.2
  first turn in window 2026-11-18T19:25:10.031Z 39.2 min (opening reply was split across turns; not the whole map cost)
  input_tokens 174
  output_tokens 84933
  cache_read_input_tokens 13877143
  cache_creation_input_tokens 252271

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T19-27-01-417Z_f727e1b3-84e7-4b85-8a3d-23e34fd3e538.jsonl):
  models gpt-6.2-astra
  effort high
  turns 4
  calls 51
  average context per call 70623
  working minutes 9.4
  first turn in window 2026-11-18T19:27:02.223Z 5.2 min
  input_tokens 112631
  output_tokens 17753
  cache_read_input_tokens 3489152
  cache_creation_input_tokens 0
  reasoning_output_tokens 1170

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c61d4789-a78e-46f0-862a-9e6ae3d8f784.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 40
  average context per call 133098
  working minutes 9.0
  first turn in window 2026-11-18T19:27:05.685Z 4.4 min
  input_tokens 82
  output_tokens 48763
  cache_read_input_tokens 5161841
  cache_creation_input_tokens 161997

seat E (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T19-27-06-027Z_58804d13-9c64-4230-8286-dc47a46fc087.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 4
  calls 57
  average context per call 79164
  working minutes 12.3
  first turn in window 2026-11-18T19:27:06.941Z 4.0 min
  input_tokens 111106
  output_tokens 28197
  cache_read_input_tokens 4401236
  cache_creation_input_tokens 0
  reasoning_output_tokens 13976

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-18T19:25:10.031Z 39.2 min, output A=84933 B=17753 D=48763 E=28197
  total operator wait 39.2 min
