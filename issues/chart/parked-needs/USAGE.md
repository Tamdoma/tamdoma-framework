chart parked-needs - operator wait 18.7 min, operator turns 2; A=55452, B=36430, C=unmeasured output

window 2026-12-03T19:02:29.000Z to 2026-12-03T19:21:09.000Z, 2026-12-03T21:24:15.000Z to 2026-12-03T21:24:24.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/78c6785d-437e-46ea-9769-8e52f87abb25.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ecbf14e0-9409-4538-b161-8a27f52cbb82.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 70
  average context per call 197716
  working minutes 18.7
  first turn in window 2026-12-03T19:01:20.732Z 18.7 min (opening reply was split across turns; not the whole map cost)
  input_tokens 142
  output_tokens 55452
  cache_read_input_tokens 13628923
  cache_creation_input_tokens 211049

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0b795f72-642f-4a62-b289-0dd556755d37.jsonl):
  models claude-fable-5-2
  effort medium
  turns 7
  calls 22
  average context per call 130371
  working minutes 6.4
  first turn in window 2026-12-03T19:02:43.026Z 1.8 min
  input_tokens 54
  output_tokens 36430
  cache_read_input_tokens 2711908
  cache_creation_input_tokens 156195

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-03T19:01:20.732Z 18.7 min, output A=55709 B=36430
  2026-12-03T21:23:48.350Z 0.1 min, output A=1200 B=0
  total operator wait 18.7 min
