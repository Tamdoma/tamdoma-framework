chart walk-stop-truth - operator wait 54.3 min, operator turns 1; A=117969, B=161490, C=unmeasured output

window 2026-11-23T19:11:18.000Z to 2026-11-23T20:05:36.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3272b1f3-4d9f-433e-a064-da5c18edf3c7.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 114
  average context per call 185525
  working minutes 54.3
  first turn in window 2026-11-23T19:10:41.135Z 54.3 min (opening reply was split across turns; not the whole map cost)
  input_tokens 232
  output_tokens 117969
  cache_read_input_tokens 20778035
  cache_creation_input_tokens 371614

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e26287aa-8419-44ef-9359-4c47984a6a0e.jsonl):
  models claude-fable-5-2
  effort high
  turns 8
  calls 117
  average context per call 168331
  working minutes 27.8
  first turn in window 2026-11-23T19:15:35.726Z 8.2 min
  input_tokens 232
  output_tokens 161490
  cache_read_input_tokens 19255643
  cache_creation_input_tokens 438830

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-23T19:10:41.135Z 54.3 min, output A=117969 B=161490
  total operator wait 54.3 min
