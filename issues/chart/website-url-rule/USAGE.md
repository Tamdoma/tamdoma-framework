chart website-url-rule - operator wait 179.3 min, operator turns 3; A=300590, B=150041, C=164869, D=165631 output

window 2026-11-14T00:16:56.000Z to 2026-11-14T02:48:44.000Z, 2026-11-14T08:38:23.000Z to 2026-11-14T09:08:38.836Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fb4e3f6e-c00b-43fb-80ed-f535bbc28115.jsonl):
  models claude-opus-5-5
  effort high
  turns 3
  calls 329
  average context per call 177396
  working minutes 179.3
  first turn in window 2026-11-14T00:16:32.076Z 53.4 min
  input_tokens 701
  output_tokens 300590
  cache_read_input_tokens 57495410
  cache_creation_input_tokens 867240

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/14/rollout-2026-11-14T01-18-18-01a1d76b-58ab-7923-9940-3207771f9aff.jsonl):
  models gpt-6.1-sol
  effort high
  turns 16
  calls 163
  average context per call 223712
  working minutes 90.7
  first turn in window 2026-11-14T00:18:19.094Z 7.9 min
  input_tokens 36465010
  cached_input_tokens 35923840
  output_tokens 150041
  reasoning_output_tokens 79217

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-14T00-18-19-369Z_ede46e31-eb62-428e-9745-de851b387653.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-14T01-13-12-633Z_6d1b73c4-87af-4d6b-b34f-5cb708150884.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 14
  calls 256
  average context per call 229456
  working minutes 93.1
  first turn in window 2026-11-14T00:18:20.124Z 37.7 min
  input_tokens 481084
  output_tokens 164869
  cache_read_input_tokens 58259736
  cache_creation_input_tokens 0
  reasoning_output_tokens 78682

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/def78824-b64f-436b-9458-3a9b4f64f2fe.jsonl):
  models claude-fable-5-2
  effort medium
  turns 19
  calls 136
  average context per call 160942
  working minutes 35.1
  first turn in window 2026-11-14T00:18:21.090Z 6.9 min
  input_tokens 287
  output_tokens 165631
  cache_read_input_tokens 21315296
  cache_creation_input_tokens 572490

operator turns
  2026-11-14T00:16:32.076Z 53.4 min, output A=74414 B=35101 C=3445 D=64972
  2026-11-14T01:13:01.618Z 95.7 min, output A=165656 B=102587 C=128190 D=69943
  2026-11-14T08:38:05.157Z 30.2 min, output A=60926 B=12353 C=33234 D=30716
  total operator wait 179.3 min
