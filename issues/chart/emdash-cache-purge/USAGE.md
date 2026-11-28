chart emdash-cache-purge - operator wait 35.8 min, operator turns 2; A=90403, B=71451, C=unmeasured output

window 2026-11-24T17:50:05.000Z to 2026-11-24T18:34:19.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/cd9c7429-c35d-4796-9efa-23c2b7603ff3.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 104
  average context per call 172040
  working minutes 35.8
  first turn in window 2026-11-24T17:49:30.018Z 27.2 min (opening reply was split across turns; not the whole map cost)
  input_tokens 214
  output_tokens 90403
  cache_read_input_tokens 17619193
  cache_creation_input_tokens 272714

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/53f6791e-d399-4e0d-ba27-f0a5484859ac.jsonl):
  models claude-fable-5-2
  effort high
  turns 3
  calls 45
  average context per call 148578
  working minutes 16.1
  first turn in window 2026-11-24T17:51:24.137Z 8.5 min
  input_tokens 89
  output_tokens 71451
  cache_read_input_tokens 6485655
  cache_creation_input_tokens 200259

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-24T17:49:30.018Z 27.2 min, output A=64514 B=47779
  2026-11-24T18:25:33.684Z 8.7 min, output A=25889 B=23672
  total operator wait 35.8 min
