chart name-coverage - operator wait 31.5 min, operator turns 1; A=200112 (subagents 131809), B=38694 (subagents unmeasured) output

window 2026-12-16T13:38:28.000Z to 2026-12-16T14:10:33.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7f3f4fb5-3fe8-4ff2-b3fc-f936d5596019.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 30
  average context per call 265077
  working minutes 31.5
  first turn in window 2026-12-16T13:38:21.165Z 31.5 min
  input_tokens 57
  output_tokens 68303
  cache_read_input_tokens 7656193
  cache_creation_input_tokens 296073
  subagents calls 142, input_tokens 286, output_tokens 131809, cache_read_input_tokens 14268011, cache_creation_input_tokens 454706

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-16T13-39-52-455Z_43ead28f-2d69-44b5-9342-b433ca03ca73.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-16T14-06-43-665Z_f100a4dc-2ab9-419c-a51d-207da91fe6ea.jsonl):
  models gpt-6.3-astra
  effort high
  turns 5
  calls 99
  average context per call 112685
  working minutes 24.5
  first turn in window 2026-12-16T13:39:53.099Z 9.3 min
  input_tokens 231744
  output_tokens 38694
  cache_read_input_tokens 10924088
  cache_creation_input_tokens 0
  reasoning_output_tokens 6772
  subagents unmeasured (pi)

operator turns
  2026-12-16T13:38:21.165Z 31.5 min, output A=68303 B=38694
  total operator wait 31.5 min
