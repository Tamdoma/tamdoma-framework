chart seo-audit-lane - operator wait 48.4 min, operator turns 1; A=115814, B=25919, D=179658 output

window 2026-11-21T01:41:02.000Z to 2026-11-21T02:29:25.271Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e1e1ba8d-ec59-4101-b35c-5f667204e34e.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 105
  average context per call 177245
  working minutes 48.4
  first turn in window 2026-11-21T01:40:33.460Z 48.4 min (opening reply was split across turns; not the whole map cost)
  input_tokens 212
  output_tokens 115814
  cache_read_input_tokens 18245646
  cache_creation_input_tokens 364887

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/21/rollout-2026-11-21T02-42-28-01a1fbc4-e993-7550-8f34-5fa82e3a1596.jsonl):
  models gpt-6.2-astra
  effort high
  turns 5
  calls 55
  average context per call 128793
  working minutes 11.7
  first turn in window 2026-11-21T01:42:28.682Z 5.3 min
  input_tokens 7083590
  cached_input_tokens 6892800
  output_tokens 25919
  reasoning_output_tokens 2237

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bd89e1d4-354e-4be8-8082-b73404669276.jsonl):
  models claude-fable-5-2
  effort high
  turns 5
  calls 76
  average context per call 169909
  working minutes 33.0
  first turn in window 2026-11-21T01:42:29.908Z 15.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 154
  output_tokens 179658
  cache_read_input_tokens 12321957
  cache_creation_input_tokens 590989

operator turns
  2026-11-21T01:40:33.460Z 48.4 min, output A=115814 B=25919 D=179658
  total operator wait 48.4 min
