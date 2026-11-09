chart photo-sourcing-lane - operator wait 18.8 min, operator turns 1; A=56648, B=22159 output

window 2026-11-08T17:13:40.000Z to 2026-11-08T17:32:43.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fa8c0b54-9f73-4d6a-a762-eb275b6eaad4.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 60
  average context per call 156020
  working minutes 18.8
  first turn in window 2026-11-08T17:13:16.466Z 18.8 min
  input_tokens 117
  output_tokens 56648
  cache_read_input_tokens 9212138
  cache_creation_input_tokens 148944

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/08/rollout-2026-11-08T18-14-21-01a1bc27-695f-7c33-9730-7d993f4c2567.jsonl):
  models gpt-6.1-sol
  effort high
  turns 8
  calls 68
  average context per call 97855
  working minutes 11.0
  first turn in window 2026-11-08T17:14:22.093Z 4.0 min
  input_tokens 6654123
  cached_input_tokens 6432768
  output_tokens 22159
  reasoning_output_tokens 6595

operator turns
  2026-11-08T17:13:16.466Z 18.8 min, output A=56648 B=22159
  total operator wait 18.8 min
