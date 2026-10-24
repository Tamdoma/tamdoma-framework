chart hook-evidence-integrity - operator wait 23.3 min, operator turns 3; A=75558, B=25572 output

window 2026-10-22T18:28:08.000Z to 2026-10-22T18:53:34.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 9f0a484c-b916-4622-a1a1-a39029024753):
  models claude-opus-5-5
  effort high
  turns 3
  calls 58
  average context per call 156811
  working minutes 23.3
  first turn in window 2026-10-22T18:27:04.382Z 16.7 min (opening reply was split across turns; not the whole map cost)
  input_tokens 113
  output_tokens 75558
  cache_read_input_tokens 8874912
  cache_creation_input_tokens 220015

seat B (harness codex, sessions 01a164de-de19-7a11-8744-e816e41a44c1):
  models gpt-6.1-sol
  effort medium
  turns 3
  calls 45
  average context per call 112595
  working minutes 10.2
  first turn in window 2026-10-22T18:29:18.611Z 5.8 min
  input_tokens 5066759
  cached_input_tokens 4879616
  output_tokens 25572
  reasoning_output_tokens 6866

operator turns
  2026-10-22T18:27:04.382Z 16.7 min, output A=53490 B=17647
  2026-10-22T18:46:09.418Z 1.2 min, output A=7389 B=0
  2026-10-22T18:48:01.915Z 5.3 min, output A=14679 B=7925
  total operator wait 23.3 min
