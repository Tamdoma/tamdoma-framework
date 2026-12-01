chart google-ads-tags - operator wait 33.4 min, operator turns 10; A=96837, B=57511, C=unmeasured output

window 2026-11-30T14:58:19.000Z to 2026-11-30T15:21:55.000Z, 2026-11-30T18:11:58.000Z to 2026-11-30T18:33:38.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1fa1a9b0-bdaf-4b29-94a6-afc3363744b0.jsonl):
  models claude-opus-5-5
  effort high
  turns 8
  calls 105
  average context per call 164857
  working minutes 33.4
  first turn in window 2026-11-30T14:56:39.925Z 5.4 min
  input_tokens 227
  output_tokens 96837
  cache_read_input_tokens 17100258
  cache_creation_input_tokens 209538

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f323f292-0de2-48c1-a288-88bf86cd84b1.jsonl):
  models claude-fable-5-2
  effort medium
  turns 8
  calls 41
  average context per call 123633
  working minutes 10.4
  first turn in window 2026-11-30T14:59:01.828Z 1.0 min
  input_tokens 90
  output_tokens 57511
  cache_read_input_tokens 4744067
  cache_creation_input_tokens 324798

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-30T14:56:39.925Z 5.4 min, output A=15139 B=10362
  2026-11-30T15:04:10.046Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0
  2026-11-30T15:06:31.702Z 0.1 min, output A=428 B=9461
  2026-11-30T15:08:19.243Z 0.1 min, output A=237 B=501
  2026-11-30T15:14:11.302Z 0.2 min, output A=874 B=0
  2026-11-30T15:14:42.373Z 0.1 min, output A=624 B=0
  2026-11-30T15:15:24.648Z 6.5 min, output A=17550 B=11982
  2026-11-30T18:11:39.842Z 5.8 min, output A=17878 B=7831
  2026-11-30T18:18:25.362Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0
  2026-11-30T18:18:29.758Z 15.1 min, output A=44107 B=17374
  total operator wait 33.4 min
