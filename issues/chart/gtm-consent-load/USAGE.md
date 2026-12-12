chart gtm-consent-load - operator wait 12.9 min, operator turns 1; A=40952, C=19287, B=unmeasured output

window 2026-12-10T20:06:00.000Z to 2026-12-10T20:19:15.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b5340579-cbf0-44ad-8701-338b12eb6763.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 23
  average context per call 250561
  working minutes 12.9
  first turn in window 2026-12-10T20:05:30.469Z 12.9 min
  input_tokens 49
  output_tokens 40952
  cache_read_input_tokens 5542462
  cache_creation_input_tokens 220389

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e625b4ba-7e11-4ba1-929a-bfc5405aae64.jsonl):
  models claude-fable-5-2
  effort medium
  turns 5
  calls 24
  average context per call 90254
  working minutes 3.3
  first turn in window 2026-12-10T20:09:20.853Z 0.6 min
  input_tokens 53
  output_tokens 19287
  cache_read_input_tokens 2079071
  cache_creation_input_tokens 86974

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-10T20:05:30.469Z 12.9 min, output A=40952 C=19287
  total operator wait 12.9 min
