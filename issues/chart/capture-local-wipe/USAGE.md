chart capture-local-wipe - operator wait 1.1 min, operator turns 2; A=9615, B=9627 output

window 2026-11-20T13:27:43.000Z to 2026-11-20T13:30:22.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0e9b501e-7e6a-4dda-bc1c-a05691f1e8b8.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 8
  average context per call 189230
  working minutes 1.1
  first turn in window 2026-11-20T13:25:32.161Z 0.2 min
  input_tokens 18
  output_tokens 9615
  cache_read_input_tokens 1498529
  cache_creation_input_tokens 15290

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bf1ec1da-c501-4a91-9de6-0902a3281aac.jsonl):
  models claude-fable-5-2
  effort medium
  turns 1
  calls 9
  average context per call 138316
  working minutes 1.6
  first turn in window 2026-11-20T13:27:43.939Z 1.6 min
  input_tokens 17
  output_tokens 9627
  cache_read_input_tokens 1087762
  cache_creation_input_tokens 157061

operator turns
  2026-11-20T13:25:32.161Z 0.2 min, output A=4728 B=9021
  2026-11-20T13:29:16.698Z 0.8 min, output A=4887 B=606
  total operator wait 1.1 min
