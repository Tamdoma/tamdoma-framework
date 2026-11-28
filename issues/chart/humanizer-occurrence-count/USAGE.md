chart humanizer-occurrence-count - operator wait 35.4 min, operator turns 2; A=79486, B=44728 output

window 2026-11-11T16:53:06.000Z to 2026-11-11T17:28:18.000Z, 2026-11-24T18:39:27.000Z to 2026-11-24T18:39:44.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3456d8af-3504-47d7-97ae-846fd5df15e4.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/55d03b0d-e499-4ba5-b9af-01254fd5ea9d.jsonl):
  models claude-fable-5-2, claude-opus-5-5
  effort high
  turns 2
  calls 55
  average context per call 166907
  working minutes 35.4
  first turn in window 2026-11-11T16:52:31.571Z 35.2 min (opening reply was split across turns; not the whole map cost)
  input_tokens 111
  output_tokens 79486
  cache_read_input_tokens 8877385
  cache_creation_input_tokens 302386

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/11/rollout-2026-11-11T17-54-17-01a1cb88-1e72-7a11-8b44-95d0f38ab09a.jsonl):
  models gpt-6.1-sol
  effort high
  turns 3
  calls 59
  average context per call 166756
  working minutes 20.5
  first turn in window 2026-11-11T16:54:18.296Z 11.3 min
  input_tokens 9838612
  cached_input_tokens 9636864
  output_tokens 44728
  reasoning_output_tokens 11225

operator turns
  2026-11-11T16:52:31.571Z 35.2 min, output A=82840 B=44728
  2026-11-24T18:38:15.551Z 0.2 min, output A=2019 B=0
  total operator wait 35.4 min
