chart analytics-live-readback - operator wait 12.8 min, operator turns 1; A=36793, B=11480, C=unmeasured output

window 2026-12-03T20:48:02.000Z to 2026-12-03T21:00:52.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3c69cc5b-807e-4212-918a-933034835f18.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 52
  average context per call 163403
  working minutes 12.8
  first turn in window 2026-12-03T20:47:54.179Z 12.8 min
  input_tokens 101
  output_tokens 36793
  cache_read_input_tokens 8333797
  cache_creation_input_tokens 163072

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5ab2e66b-b2a8-4113-b3e5-ee9cf6275aef.jsonl):
  models claude-fable-5-2
  effort medium
  turns 2
  calls 14
  average context per call 94204
  working minutes 2.0
  first turn in window 2026-12-03T20:51:27.324Z 1.6 min
  input_tokens 30
  output_tokens 11480
  cache_read_input_tokens 1236392
  cache_creation_input_tokens 82435

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-03T20:47:54.179Z 12.8 min, output A=36793 B=11480
  total operator wait 12.8 min
