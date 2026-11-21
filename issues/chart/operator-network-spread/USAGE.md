chart operator-network-spread - operator wait 39.3 min, operator turns 2; A=105363, B=95373, C=unmeasured output

window 2026-11-19T15:15:33.000Z to 2026-11-19T15:52:01.000Z, 2026-11-20T08:37:41.000Z to 2026-11-20T08:40:40.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/9f7b0b89-fb6c-41b7-8213-84031c8053cb.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e6740140-d3a6-4874-a74a-545fa80ab167.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 95
  average context per call 151978
  working minutes 39.3
  first turn in window 2026-11-19T15:15:09.346Z 36.5 min (opening reply was split across turns; not the whole map cost)
  input_tokens 184
  output_tokens 105363
  cache_read_input_tokens 14083788
  cache_creation_input_tokens 353943

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3f234154-17af-4a92-a6ae-a823d959ed3e.jsonl):
  models claude-fable-5-2
  effort medium
  turns 7
  calls 53
  average context per call 161275
  working minutes 17.4
  first turn in window 2026-11-19T15:16:25.895Z 8.7 min
  input_tokens 112
  output_tokens 95373
  cache_read_input_tokens 8177720
  cache_creation_input_tokens 369759
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3f234154-17af-4a92-a6ae-a823d959ed3e.jsonl totalCostUSD 21.11097289999999 (whole-session figure; can include other charts)

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-19T15:15:09.346Z 36.5 min, output A=94245 B=95373
  2026-11-20T08:37:25.717Z 2.9 min, output A=11118 B=0
  total operator wait 39.3 min
