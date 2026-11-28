chart satellite-sourced-names - operator wait 21.1 min, operator turns 1; A=68417, B=43932, C=unmeasured output

window 2026-11-28T18:04:50.000Z to 2026-11-28T18:26:03.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/5bc6fcf3-65dc-4e2f-81c3-d7abc5f0f4fe.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 68
  average context per call 183280
  working minutes 21.1
  first turn in window 2026-11-28T18:04:13.050Z 21.1 min (opening reply was split across turns; not the whole map cost)
  input_tokens 143
  output_tokens 68417
  cache_read_input_tokens 12201712
  cache_creation_input_tokens 261158

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bb75c46e-3895-4381-bcad-ae3cd786bde4.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 42
  average context per call 137692
  working minutes 7.6
  first turn in window 2026-11-28T18:05:45.676Z 4.2 min
  input_tokens 86
  output_tokens 43932
  cache_read_input_tokens 5617280
  cache_creation_input_tokens 165690

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-28T18:04:13.050Z 21.1 min, output A=68417 B=43932
  total operator wait 21.1 min
