chart mini-blueprint-path - operator wait 37.9 min, operator turns 2; A=93748, B=144663, C=unmeasured output

window 2026-11-22T13:23:22.000Z to 2026-11-22T14:05:10.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ca35f6be-2e10-4d07-926d-e49fec801e7d.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 91
  average context per call 169590
  working minutes 37.9
  first turn in window 2026-11-22T13:22:54.943Z 30.2 min (opening reply was split across turns; not the whole map cost)
  input_tokens 185
  output_tokens 93748
  cache_read_input_tokens 15124427
  cache_creation_input_tokens 308086

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/09c8e325-3c64-42f1-88b6-94036c922d39.jsonl):
  models claude-fable-5-2
  effort high
  turns 7
  calls 81
  average context per call 171789
  working minutes 27.1
  first turn in window 2026-11-22T13:24:17.281Z 4.3 min
  input_tokens 163
  output_tokens 144663
  cache_read_input_tokens 13481284
  cache_creation_input_tokens 433435

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-22T13:22:54.943Z 30.2 min, output A=71996 B=122432
  2026-11-22T13:57:21.000Z 7.7 min, output A=21752 B=22231
  total operator wait 37.9 min
