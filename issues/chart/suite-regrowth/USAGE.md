chart suite-regrowth - operator wait 43.8 min, operator turns 1; A=89006, B=164785, C=unmeasured output

window 2026-11-21T17:50:39.000Z to 2026-11-21T18:34:36.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-akrogon/1bf33f67-033f-4cd7-874f-8da5ff6fbae5.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 84
  average context per call 157169
  working minutes 43.8
  first turn in window 2026-11-21T17:49:51.518Z 43.8 min (opening reply was split across turns; not the whole map cost)
  input_tokens 170
  output_tokens 89006
  cache_read_input_tokens 12926940
  cache_creation_input_tokens 275065

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-akrogon/1dadedd9-fb0c-4f27-bffe-b83d1e6199ce.jsonl):
  models claude-fable-5-2
  effort high
  turns 8
  calls 112
  average context per call 152447
  working minutes 28.8
  first turn in window 2026-11-21T17:51:49.903Z 11.3 min
  input_tokens 229
  output_tokens 164785
  cache_read_input_tokens 16656356
  cache_creation_input_tokens 417473

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-21T17:49:51.518Z 43.8 min, output A=89006 B=164785
  total operator wait 43.8 min
