chart satellite-client-links - operator wait 24.2 min, operator turns 1; A=60505, C=32998, B=unmeasured output

window 2026-12-10T19:06:31.000Z to 2026-12-10T19:30:53.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f019d3dd-8321-4c53-9679-140b50d02752.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 40
  average context per call 233340
  working minutes 24.2
  first turn in window 2026-12-10T19:06:20.329Z 24.2 min (opening reply was split across turns; not the whole map cost)
  input_tokens 83
  output_tokens 60505
  cache_read_input_tokens 8930513
  cache_creation_input_tokens 402989

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/8f6987e9-d67e-4213-9f10-64ad937033fa.jsonl):
  models claude-fable-5-2
  effort medium
  turns 3
  calls 28
  average context per call 140900
  working minutes 5.8
  first turn in window 2026-12-10T19:07:57.030Z 3.1 min
  input_tokens 57
  output_tokens 32998
  cache_read_input_tokens 3779477
  cache_creation_input_tokens 165655

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-10T19:06:20.329Z 24.2 min, output A=60505 C=32998
  total operator wait 24.2 min
