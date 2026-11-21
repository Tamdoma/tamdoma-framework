chart analytics-tags - operator wait 33.7 min, operator turns 1; A=97756, B=25078, D=109509 output

window 2026-11-21T02:33:32.000Z to 2026-11-21T03:07:25.294Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/840a1ce5-b533-42ae-9c4b-dc9006e2706c.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 106
  average context per call 168192
  working minutes 33.7
  first turn in window 2026-11-21T02:32:51.512Z 33.7 min (opening reply was split across turns; not the whole map cost)
  input_tokens 209
  output_tokens 97756
  cache_read_input_tokens 17538245
  cache_creation_input_tokens 289923

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/21/rollout-2026-11-21T03-34-26-01a1fbf4-7f16-7da1-9ff4-c92eca189ba8.jsonl):
  models gpt-6.2-astra
  effort high
  turns 4
  calls 58
  average context per call 123208
  working minutes 11.9
  first turn in window 2026-11-21T02:34:27.163Z 6.2 min
  input_tokens 7146068
  cached_input_tokens 6960896
  output_tokens 25078
  reasoning_output_tokens 2575

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/6c51c7b4-7d36-4bc1-bdb9-40e1aefe3ed1.jsonl):
  models claude-fable-5-2
  effort high
  turns 6
  calls 48
  average context per call 174153
  working minutes 19.2
  first turn in window 2026-11-21T02:34:28.830Z 3.2 min
  input_tokens 101
  output_tokens 109509
  cache_read_input_tokens 7973669
  cache_creation_input_tokens 385585

operator turns
  2026-11-21T02:32:51.512Z 33.7 min, output A=97756 B=25078 D=109509
  total operator wait 33.7 min
