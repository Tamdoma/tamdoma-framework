chart website-checkers - operator wait 53.1 min, operator turns 1; A=108872, C=49679, B=53031 output

window 2026-10-29T09:35:12.000Z to 2026-10-29T10:28:30.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions debc05af-f1af-4605-8d76-6fbeecca698e):
  models claude-opus-5-5
  effort high
  turns 1
  calls 87
  average context per call 230728
  working minutes 53.1
  first turn in window 2026-10-29T09:34:47.243Z 53.1 min
  input_tokens 160
  output_tokens 108872
  cache_read_input_tokens 19823005
  cache_creation_input_tokens 250162

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-29T09-35-21-810Z_01a18703-96d2-700a-87d1-a58a3c7bed9f.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 5
  calls 64
  average context per call 98316
  working minutes 23.3
  first turn in window 2026-10-29T09:39:05.178Z 5.4 min
  input_tokens 172545
  output_tokens 49679
  cache_read_input_tokens 6119692
  cache_creation_input_tokens 0
  reasoning_output_tokens 25289

seat B (harness codex, sessions 01a18703-8761-7be1-b25e-4865262eb699):
  models gpt-6.1-sol
  effort high
  turns 5
  calls 88
  average context per call 164707
  working minutes 31.4
  first turn in window 2026-10-29T09:39:04.367Z 11.7 min
  input_tokens 14494233
  cached_input_tokens 14284544
  output_tokens 53031
  reasoning_output_tokens 20890

operator turns
  2026-10-29T09:34:47.243Z 53.1 min, output A=108872 C=49679 B=53031
  total operator wait 53.1 min
