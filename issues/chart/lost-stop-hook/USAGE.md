chart lost-stop-hook - operator wait 17.1 min, operator turns 1; A=41838, B=47360, C=unmeasured output

window 2026-11-24T13:14:00.000Z to 2026-11-24T13:31:10.058Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fd0c9209-730c-4fe5-b4ed-95dd3d6fa531.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 48
  average context per call 193779
  working minutes 17.1
  first turn in window 2026-11-24T13:13:32.361Z 17.1 min (opening reply was split across turns; not the whole map cost)
  input_tokens 102
  output_tokens 41838
  cache_read_input_tokens 9133014
  cache_creation_input_tokens 168257
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fd0c9209-730c-4fe5-b4ed-95dd3d6fa531.jsonl totalCostUSD 2.697599200000001 (whole-session figure; can include other charts)

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3451a5ee-17a7-413c-8db5-1bfcd37a2743.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/a2550071-ccd8-478f-b1c6-07541df5b717.jsonl):
  models claude-fable-5-2
  effort high
  turns 5
  calls 41
  average context per call 117967
  working minutes 8.3
  input_tokens 84
  output_tokens 47360
  cache_read_input_tokens 4693086
  cache_creation_input_tokens 143458

seat C: usage unmeasured (unknown harness agy)
seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-24T13:13:32.361Z 17.1 min, output A=41838 B=47360
  total operator wait 17.1 min
