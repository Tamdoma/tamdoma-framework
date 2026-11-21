chart area-facts-in-context - operator wait 22.5 min, operator turns 2; A=72590, B=39547, C=unmeasured output

window 2026-11-19T16:17:58.000Z to 2026-11-19T16:37:07.000Z, 2026-11-20T11:24:41.000Z to 2026-11-20T11:28:06.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/8757ea9b-b193-4002-a0b2-814cfe047deb.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0e9b501e-7e6a-4dda-bc1c-a05691f1e8b8.jsonl):
  models claude-opus-5-5
  effort high
  turns 2
  calls 84
  average context per call 148895
  working minutes 22.5
  first turn in window 2026-11-19T16:17:38.528Z 19.1 min
  input_tokens 166
  output_tokens 72590
  cache_read_input_tokens 12328901
  cache_creation_input_tokens 178139

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f065ae2a-517a-49ce-826b-f6daf52dd010.jsonl):
  models claude-fable-5-2
  effort medium
  turns 3
  calls 32
  average context per call 126344
  working minutes 7.0
  first turn in window 2026-11-19T16:19:15.597Z 3.6 min
  input_tokens 65
  output_tokens 39547
  cache_read_input_tokens 3893815
  cache_creation_input_tokens 149142
  session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f065ae2a-517a-49ce-826b-f6daf52dd010.jsonl totalCostUSD 6.012291200000002 (whole-session figure; can include other charts)

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-19T16:17:38.528Z 19.1 min, output A=57092 B=39547
  2026-11-20T11:24:15.403Z 3.3 min, output A=16849 B=0
  total operator wait 22.5 min
