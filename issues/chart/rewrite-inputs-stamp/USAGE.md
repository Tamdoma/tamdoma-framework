chart rewrite-inputs-stamp - operator wait 18.2 min, operator turns 1; A=68428, B=45383, C=unmeasured output

window 2026-11-20T11:05:05.000Z to 2026-11-20T11:23:29.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/28635dee-3548-4a43-8c4a-ccf06c41e9b3.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 74
  average context per call 181819
  working minutes 18.2
  first turn in window 2026-11-20T11:04:42.081Z 18.2 min
  input_tokens 151
  output_tokens 68428
  cache_read_input_tokens 13261510
  cache_creation_input_tokens 192969

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bf1ec1da-c501-4a91-9de6-0902a3281aac.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 37
  average context per call 153804
  working minutes 7.5
  first turn in window 2026-11-20T11:05:54.516Z 4.2 min
  input_tokens 76
  output_tokens 45383
  cache_read_input_tokens 5483150
  cache_creation_input_tokens 207540

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-20T11:04:42.081Z 18.2 min, output A=68428 B=45383
  total operator wait 18.2 min
