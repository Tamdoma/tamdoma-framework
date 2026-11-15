chart menu-script - operator wait 45.6 min, operator turns 1; A=94609, B=37992, C=46247, D=57385 output

window 2026-11-13T23:03:31.000Z to 2026-11-13T23:49:18.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c39127d3-5a8f-4e39-8696-a3c8441cc964.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 105
  average context per call 163634
  working minutes 45.6
  first turn in window 2026-11-13T23:02:57.623Z 45.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 214
  output_tokens 94609
  cache_read_input_tokens 16881632
  cache_creation_input_tokens 299762

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/14/rollout-2026-11-14T00-04-33-01a1d727-d196-7a22-a0b1-7a010e4f9bad.jsonl):
  models gpt-6.1-sol
  effort high
  turns 5
  calls 66
  average context per call 154190
  working minutes 23.7
  first turn in window 2026-11-13T23:04:33.570Z 9.9 min
  input_tokens 10176540
  cached_input_tokens 9479552
  output_tokens 37992
  reasoning_output_tokens 15022

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-13T23-04-33-828Z_bd2ab4fb-ac5a-43ce-9dc5-34a17669b56f.jsonl):
  models muse-wonder-full-1.0
  effort high
  turns 5
  calls 63
  average context per call 108706
  working minutes 12.5
  first turn in window 2026-11-13T23:04:34.564Z 3.4 min
  input_tokens 160846
  output_tokens 46247
  cache_read_input_tokens 6687640
  cache_creation_input_tokens 0
  reasoning_output_tokens 22639

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e17d090a-08c2-4510-a360-9843e039d099.jsonl):
  models claude-fable-5-2
  effort medium
  turns 8
  calls 41
  average context per call 139438
  working minutes 12.2
  first turn in window 2026-11-13T23:04:36.012Z 1.1 min
  input_tokens 92
  output_tokens 57385
  cache_read_input_tokens 5547168
  cache_creation_input_tokens 169684

operator turns
  2026-11-13T23:02:57.623Z 45.6 min, output A=94609 B=37992 C=46247 D=57385
  total operator wait 45.6 min
