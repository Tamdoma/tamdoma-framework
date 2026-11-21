chart dist-checker-truth - operator wait 40.1 min, operator turns 1; A=82663, B=26377, D=160955 output

window 2026-11-20T23:56:15.000Z to 2026-11-21T00:36:23.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b9a5eab9-5401-432e-ac52-3915c068c6a7.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 76
  average context per call 179390
  working minutes 40.1
  first turn in window 2026-11-20T23:55:44.705Z 40.1 min (opening reply was split across turns; not the whole map cost)
  input_tokens 155
  output_tokens 82663
  cache_read_input_tokens 13376741
  cache_creation_input_tokens 256722

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/21/rollout-2026-11-21T00-58-01-01a1fb65-4a08-72f2-b460-d7dc08ddb2dc.jsonl):
  models gpt-6.2-astra
  effort high
  turns 4
  calls 43
  average context per call 103759
  working minutes 10.7
  first turn in window 2026-11-20T23:58:02.097Z 5.5 min
  input_tokens 4461646
  cached_input_tokens 4313856
  output_tokens 26377
  reasoning_output_tokens 5725

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7d9094b5-4996-4fb9-b5eb-71b315de6aa8.jsonl):
  models claude-fable-5-2
  effort high
  turns 4
  calls 62
  average context per call 182771
  working minutes 29.0
  first turn in window 2026-11-20T23:58:04.124Z 12.9 min (opening reply was split across turns; not the whole map cost)
  input_tokens 127
  output_tokens 160955
  cache_read_input_tokens 10880645
  cache_creation_input_tokens 451059

operator turns
  2026-11-20T23:55:44.705Z 40.1 min, output A=82663 B=26377 D=160955
  total operator wait 40.1 min
