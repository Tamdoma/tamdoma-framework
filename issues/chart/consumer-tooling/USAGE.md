chart consumer-tooling - operator wait 54.3 min, operator turns 1; A=87974, B=166235, C=unmeasured output

window 2026-11-24T00:09:59.000Z to 2026-11-24T01:04:16.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/57411343-1dbf-4ddb-8c65-36d9d2acf22d.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 99
  average context per call 161997
  working minutes 54.3
  first turn in window 2026-11-24T00:09:11.518Z 54.3 min (opening reply was split across turns; not the whole map cost)
  input_tokens 205
  output_tokens 87974
  cache_read_input_tokens 15775007
  cache_creation_input_tokens 262457

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/55755094-a080-475f-9fcb-3e7a92e05b15.jsonl):
  models claude-fable-5-2
  effort high
  turns 5
  calls 51
  average context per call 180949
  working minutes 32.8
  first turn in window 2026-11-24T00:14:18.407Z 3.5 min
  input_tokens 105
  output_tokens 166235
  cache_read_input_tokens 8802211
  cache_creation_input_tokens 426105

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-24T00:09:11.518Z 54.3 min, output A=88467 B=166235
  total operator wait 54.3 min
