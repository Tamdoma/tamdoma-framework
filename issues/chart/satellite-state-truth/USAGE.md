chart satellite-state-truth - operator wait 60.3 min, operator turns 1; A=112402, B=227594, C=unmeasured output

window 2026-11-23T20:06:56.000Z to 2026-11-23T21:07:23.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/292fb017-d127-4332-b353-4564ec31f67f.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 128
  average context per call 175643
  working minutes 60.3
  first turn in window 2026-11-23T20:06:21.101Z 60.3 min (opening reply was split across turns; not the whole map cost)
  input_tokens 271
  output_tokens 112402
  cache_read_input_tokens 22129410
  cache_creation_input_tokens 352639

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/960176cc-59d6-4476-807d-ee98eb8c498d.jsonl):
  models claude-fable-5-2
  effort high
  turns 15
  calls 105
  average context per call 175838
  working minutes 39.2
  first turn in window 2026-11-23T20:10:11.540Z 1.5 min
  input_tokens 228
  output_tokens 227594
  cache_read_input_tokens 17893657
  cache_creation_input_tokens 569111

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-23T20:06:21.101Z 60.3 min, output A=112402 B=227594
  total operator wait 60.3 min
