chart fixture-clock - operator wait 33.5 min, operator turns 1; A=44867, B=15897, C=23147, D=unmeasured output

window 2026-11-02T18:26:29.000Z to 2026-11-02T19:00:07.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 467583ed-6040-4e63-9d13-7bae34ed0d37):
  models claude-opus-5-5
  effort high
  turns 1
  calls 40
  average context per call 202481
  working minutes 33.5
  first turn in window 2026-11-02T18:25:40.174Z 33.5 min
  input_tokens 76
  output_tokens 44867
  cache_read_input_tokens 7954617
  cache_creation_input_tokens 144534

seat B (harness codex, sessions 01a19d83-4bf3-7223-a777-bf13d2d019de):
  models gpt-6.1-sol
  effort high
  turns 3
  calls 29
  average context per call 88134
  working minutes 8.0
  first turn in window 2026-11-02T18:28:43.574Z 6.2 min
  input_tokens 2555898
  cached_input_tokens 2452480
  output_tokens 15897
  reasoning_output_tokens 3663

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-02T18-26-33-436Z_01a19d83-595b-722f-a376-38c66151055a.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 3
  calls 32
  average context per call 45309
  working minutes 18.8
  first turn in window 2026-11-02T18:28:44.184Z 7.9 min
  input_tokens 126991
  output_tokens 23147
  cache_read_input_tokens 1322904
  cache_creation_input_tokens 0
  reasoning_output_tokens 6368

seat D: usage unmeasured (unknown harness agy)

operator turns
  2026-11-02T18:25:40.174Z 33.5 min, output A=44867 B=15897 C=23147
  total operator wait 33.5 min
