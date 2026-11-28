chart update-consumer-path - operator wait 20.3 min, operator turns 1; A=52178, B=unmeasured output

window 2026-11-26T09:35:39.000Z to 2026-11-26T09:56:08.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bd4247bd-1be2-4165-92bc-27aec5b9fef2.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 52
  average context per call 166146
  working minutes 20.3
  first turn in window 2026-11-26T09:34:58.932Z 20.3 min
  input_tokens 103
  output_tokens 52178
  cache_read_input_tokens 8528384
  cache_creation_input_tokens 111104

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-11-26T09:34:58.932Z 20.3 min, output A=52178
  total operator wait 20.3 min
