chart issue-loops - operator wait 28.3 min, operator turns 1; A=70319, C=53498, B=unmeasured output

window 2026-12-02T07:51:25.000Z to 2026-12-02T08:19:46.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/dbd944d8-af12-4111-8975-82cf0531a5bc.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 74
  average context per call 173923
  working minutes 28.3
  first turn in window 2026-12-02T07:49:52.978Z 28.3 min (opening reply was split across turns; not the whole map cost)
  input_tokens 152
  output_tokens 70319
  cache_read_input_tokens 12584089
  cache_creation_input_tokens 286077

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5add3ba6-06f2-4f51-80d9-760b26940f9f.jsonl):
  models claude-fable-5-2
  effort medium
  turns 9
  calls 48
  average context per call 156648
  working minutes 9.6
  first turn in window 2026-12-02T07:52:20.245Z 1.1 min
  input_tokens 105
  output_tokens 53498
  cache_read_input_tokens 7276787
  cache_creation_input_tokens 242216

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-02T07:49:52.978Z 28.3 min, output A=70319 C=53498
  total operator wait 28.3 min
