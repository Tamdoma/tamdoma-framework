chart domain-ready-resolver - operator wait 18.2 min, operator turns 1; A=49434, B=59315, C=unmeasured output

window 2026-11-24T15:48:02.000Z to 2026-11-24T16:06:21.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fd0c9209-730c-4fe5-b4ed-95dd3d6fa531.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bf259659-cdeb-4e09-a6f7-8cba08e5d27d.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 57
  average context per call 164625
  working minutes 18.2
  input_tokens 120
  output_tokens 49434
  cache_read_input_tokens 9253253
  cache_creation_input_tokens 130280

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3451a5ee-17a7-413c-8db5-1bfcd37a2743.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fddd77af-4cf4-4dac-8b7f-50564c4af8d0.jsonl):
  models claude-fable-5-2
  effort high
  turns 4
  calls 34
  average context per call 153399
  working minutes 10.2
  input_tokens 72
  output_tokens 59315
  cache_read_input_tokens 5030126
  cache_creation_input_tokens 185376

seat C: usage unmeasured (unknown harness agy)
seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-24T15:47:18.319Z 18.2 min, output A=49434 B=59315
  total operator wait 18.2 min
