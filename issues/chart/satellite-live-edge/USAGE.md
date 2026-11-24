chart satellite-live-edge - operator wait 65.4 min, operator turns 1; A=115353, B=214502, C=unmeasured output

window 2026-11-23T23:03:02.000Z to 2026-11-24T00:08:34.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1825f725-ae5a-4a59-918f-bf60c97f49b9.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 97
  average context per call 173284
  working minutes 65.4
  first turn in window 2026-11-23T23:02:14.564Z 65.4 min (opening reply was split across turns; not the whole map cost)
  input_tokens 196
  output_tokens 115353
  cache_read_input_tokens 16338146
  cache_creation_input_tokens 470232

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/55755094-a080-475f-9fcb-3e7a92e05b15.jsonl):
  models claude-fable-5-2
  effort high
  turns 5
  calls 60
  average context per call 178529
  working minutes 44.9
  first turn in window 2026-11-23T23:08:56.372Z 21.8 min (opening reply was split across turns; not the whole map cost)
  input_tokens 124
  output_tokens 214502
  cache_read_input_tokens 10089105
  cache_creation_input_tokens 622538

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-23T23:02:14.564Z 65.4 min, output A=115353 B=214502
  total operator wait 65.4 min
