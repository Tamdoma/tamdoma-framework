chart blepsis-browser-owner - operator wait 31.1 min, operator turns 1; A=87941, C=40726, B=unmeasured output

window 2026-12-02T08:47:35.000Z to 2026-12-02T09:18:39.145Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/38f493fa-8001-4849-bcf3-4d6d416930ce.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 94
  average context per call 187359
  working minutes 31.1
  first turn in window 2026-12-02T08:47:16.314Z 31.1 min (opening reply was split across turns; not the whole map cost)
  input_tokens 195
  output_tokens 87941
  cache_read_input_tokens 17320056
  cache_creation_input_tokens 291541

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3b147bbf-f277-430c-bc0e-95eac3b12453.jsonl):
  models claude-fable-5-2
  effort medium
  turns 5
  calls 33
  average context per call 131000
  working minutes 7.3
  first turn in window 2026-12-02T08:49:38.230Z 3.3 min
  input_tokens 70
  output_tokens 40726
  cache_read_input_tokens 4174818
  cache_creation_input_tokens 148097

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-02T08:47:16.314Z 31.1 min, output A=87941 C=40726
  total operator wait 31.1 min
