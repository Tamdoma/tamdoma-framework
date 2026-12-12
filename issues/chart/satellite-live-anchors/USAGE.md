chart satellite-live-anchors - operator wait 19.3 min, operator turns 1; A=52747, C=53630, B=unmeasured output

window 2026-12-12T01:20:38.000Z to 2026-12-12T01:40:01.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e6558fbe-6ff4-4907-a781-b426f0dc235b.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 64
  average context per call 202096
  working minutes 19.3
  first turn in window 2026-12-12T01:18:25.223Z 19.3 min
  input_tokens 144
  output_tokens 52747
  cache_read_input_tokens 12815309
  cache_creation_input_tokens 118676

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c8ed07e4-be42-445a-b06a-e24aac4f9caa.jsonl):
  models claude-fable-5-2
  effort medium
  turns 7
  calls 46
  average context per call 144100
  working minutes 10.7
  first turn in window 2026-12-12T01:21:09.608Z 1.0 min
  input_tokens 99
  output_tokens 53630
  cache_read_input_tokens 6426772
  cache_creation_input_tokens 201733

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-12T01:18:25.223Z 19.3 min, output A=52747 C=53630
  total operator wait 19.3 min
