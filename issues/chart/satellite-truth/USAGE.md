chart satellite-truth - operator wait 24.2 min, operator turns 1; A=69843, C=50761, B=unmeasured output

window 2026-12-02T09:54:15.000Z to 2026-12-02T10:18:33.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/8f8052f2-79d2-4b9b-a3c4-3777d79f90f7.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 66
  average context per call 172789
  working minutes 24.2
  first turn in window 2026-12-02T09:53:53.770Z 24.2 min (opening reply was split across turns; not the whole map cost)
  input_tokens 136
  output_tokens 69843
  cache_read_input_tokens 11109490
  cache_creation_input_tokens 294435

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/cc9bce0c-bef2-4998-b3c6-1b87547e03f0.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 39
  average context per call 125302
  working minutes 9.0
  first turn in window 2026-12-02T09:58:03.742Z 4.8 min
  input_tokens 81
  output_tokens 50761
  cache_read_input_tokens 4715115
  cache_creation_input_tokens 171601

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-02T09:53:53.770Z 24.2 min, output A=69843 C=50761
  total operator wait 24.2 min
