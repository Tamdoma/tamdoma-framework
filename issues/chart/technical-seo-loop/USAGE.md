chart technical-seo-loop - operator wait 28.2 min, operator turns 1; A=90694, B=60652, C=unmeasured output

window 2026-11-28T15:50:29.000Z to 2026-11-28T16:18:48.810Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/20b35935-0f74-4e92-9066-57053c2b9370.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 99
  average context per call 162783
  working minutes 28.2
  first turn in window 2026-11-28T15:50:02.533Z 28.2 min (opening reply was split across turns; not the whole map cost)
  input_tokens 198
  output_tokens 90694
  cache_read_input_tokens 15814521
  cache_creation_input_tokens 300766

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c3674db3-6abf-4dde-96fa-6e8aa6f746d1.jsonl):
  models claude-fable-5-2
  effort medium
  turns 8
  calls 28
  average context per call 157122
  working minutes 11.0
  first turn in window 2026-11-28T15:51:12.130Z 1.8 min
  input_tokens 63
  output_tokens 60652
  cache_read_input_tokens 4112103
  cache_creation_input_tokens 287249

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-28T15:50:02.533Z 28.2 min, output A=90694 B=60652
  total operator wait 28.2 min
