chart review-by-template - operator wait 48.8 min, operator turns 2; A=129857, B=134957, C=unmeasured output

window 2026-11-22T10:23:31.000Z to 2026-11-22T11:09:23.000Z, 2026-11-22T15:26:08.000Z to 2026-11-22T15:29:12.636Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fed2b0b2-fa7f-4784-99b7-88234f352d13.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3ca5cc5a-2e33-4877-aa1a-267e19ac2e3d.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 116
  average context per call 158286
  working minutes 48.8
  first turn in window 2026-11-22T10:23:10.625Z 45.9 min (opening reply was split across turns; not the whole map cost)
  input_tokens 226
  output_tokens 129857
  cache_read_input_tokens 17954452
  cache_creation_input_tokens 406509

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/225ee1d2-0833-4e94-a1f7-710299134372.jsonl):
  models claude-fable-5-2
  effort high
  turns 12
  calls 64
  average context per call 176729
  working minutes 24.9
  first turn in window 2026-11-22T10:24:48.811Z 2.4 min
  input_tokens 145
  output_tokens 134957
  cache_read_input_tokens 10909764
  cache_creation_input_tokens 400715
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/225ee1d2-0833-4e94-a1f7-710299134372.jsonl totalCostUSD 30.57039390000002 (whole-session figure; can include other charts)

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-22T10:23:10.625Z 45.9 min, output A=115699 B=134957
  2026-11-22T15:25:47.158Z 2.9 min, output A=14793 B=0
  total operator wait 48.8 min
