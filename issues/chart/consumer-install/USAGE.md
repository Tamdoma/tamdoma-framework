chart consumer-install - operator wait 11.7 min, operator turns 1; A=44286, C=22436, B=unmeasured output

window 2026-12-10T20:19:51.000Z to 2026-12-10T20:31:36.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/17d186b4-77cb-40c2-9029-6034ebe2724c.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 24
  average context per call 257414
  working minutes 11.7
  first turn in window 2026-12-10T20:19:25.049Z 11.7 min
  input_tokens 52
  output_tokens 44286
  cache_read_input_tokens 5957417
  cache_creation_input_tokens 220469

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/a69f6ec4-3c47-4f10-9e00-16ccea3a804e.jsonl):
  models claude-fable-5-2
  effort medium
  turns 3
  calls 24
  average context per call 113482
  working minutes 3.8
  first turn in window 2026-12-10T20:22:41.805Z 2.4 min
  input_tokens 48
  output_tokens 22436
  cache_read_input_tokens 2606677
  cache_creation_input_tokens 116849

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-10T20:19:25.049Z 11.7 min, output A=44286 C=22436
  total operator wait 11.7 min
