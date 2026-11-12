chart batch-library-selection - operator wait 35.2 min, operator turns 1; A=106601, B=41522 output

window 2026-11-11T16:16:05.000Z to 2026-11-11T16:51:17.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f47ceb42-3902-49dd-a17d-8dac87cd9482.jsonl):
  models claude-fable-5-2
  effort high
  turns 1
  calls 67
  average context per call 183928
  working minutes 35.2
  first turn in window 2026-11-11T16:15:22.444Z 35.2 min (opening reply was split across turns; not the whole map cost)
  input_tokens 132
  output_tokens 106601
  cache_read_input_tokens 11966297
  cache_creation_input_tokens 356735

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/11/rollout-2026-11-11T17-17-57-01a1cb66-d8de-7bc1-926c-153ae37611ff.jsonl):
  models gpt-6.1-sol
  effort high
  turns 4
  calls 48
  average context per call 153158
  working minutes 19.4
  first turn in window 2026-11-11T16:17:57.675Z 11.7 min
  input_tokens 7351605
  cached_input_tokens 6944640
  output_tokens 41522
  reasoning_output_tokens 9511

operator turns
  2026-11-11T16:15:22.444Z 35.2 min, output A=106601 B=41522
  total operator wait 35.2 min
