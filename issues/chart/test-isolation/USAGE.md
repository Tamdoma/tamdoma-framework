chart test-isolation - operator wait 33.1 min, operator turns 1; A=68544, C=64922, B=unmeasured output

window 2026-12-02T09:19:56.000Z to 2026-12-02T09:53:02.367Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f35e4ea9-2886-45d3-8e68-e38d40ccf1ae.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 79
  average context per call 186248
  working minutes 33.1
  first turn in window 2026-12-02T09:19:12.468Z 33.1 min (opening reply was split across turns; not the whole map cost)
  input_tokens 159
  output_tokens 68544
  cache_read_input_tokens 14472908
  cache_creation_input_tokens 240526

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/92eec575-42ba-4338-95fe-02d75cc1d8d9.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 40
  average context per call 144245
  working minutes 12.0
  first turn in window 2026-12-02T09:28:29.904Z 5.0 min
  input_tokens 82
  output_tokens 64922
  cache_read_input_tokens 5588496
  cache_creation_input_tokens 181213

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-02T09:19:12.468Z 33.1 min, output A=68544 C=64922
  total operator wait 33.1 min
