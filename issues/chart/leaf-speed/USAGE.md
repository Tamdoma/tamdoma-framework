chart leaf-speed - operator wait 48.4 min, operator turns 15; A=138023, B=55055, C=unmeasured output

window 2026-10-12T20:32:43.000Z to 2026-10-12T22:07:50.015Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions cf0be9e3-21db-4a2f-9248-8cab8e0d5f5b):
  models claude-opus-5-5
  effort medium
  turns 15
  assistant messages 120
  working minutes 48.4
  first turn in window 2026-10-12T20:57:39.584Z 1.5 min (opening reply was split across turns; not the whole map cost)
  input_tokens 240
  output_tokens 138023
  cache_read_input_tokens 15394522
  cache_creation_input_tokens 332396

seat B (harness codex, sessions 01a131d1-2462-73a3-b9c2-5e6422a8132b):
  models gpt-6.1-sol
  effort high
  turns 8
  working minutes 26.3
  first turn in window 2026-10-12T20:33:58.027Z 12.9 min
  input_tokens 9558599
  cached_input_tokens 9191552
  output_tokens 55055
  reasoning_output_tokens 17477
  total_tokens 9613654

seat C: usage unmeasured (unknown harness pi)

operator turns
  2026-10-12T20:57:39.584Z 1.5 min, output A=2709 B=0
  2026-10-12T21:00:42.271Z 2.4 min, output A=10968 B=0
  2026-10-12T21:08:35.845Z 9.6 min, output A=10912 B=6930
  2026-10-12T21:18:23.862Z 0.3 min, output A=2093 B=0
  2026-10-12T21:19:19.566Z 0.3 min, output A=1661 B=0
  2026-10-12T21:20:47.503Z 2.6 min, output A=4487 B=763
  2026-10-12T21:25:45.423Z 0.2 min, output A=902 B=0
  2026-10-12T21:26:20.097Z 0.8 min, output A=5003 B=0
  2026-10-12T21:28:14.484Z 0.1 min, output A=713 B=0
  2026-10-12T21:29:20.007Z 0.5 min, output A=2612 B=0
  2026-10-12T21:32:57.633Z 8.5 min, output A=6664 B=7578
  2026-10-12T21:44:59.375Z 15.4 min, output A=28871 B=6591
  2026-10-12T22:00:27.251Z 0.2 min, output A=1116 B=0
  2026-10-12T22:01:29.957Z 1.0 min, output A=6145 B=0
  2026-10-12T22:02:47.163Z 4.9 min, output A=5086 B=2742
  total operator wait 48.4 min
