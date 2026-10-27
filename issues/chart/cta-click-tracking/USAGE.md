chart cta-click-tracking - operator wait 0.0 min, operator turns 0; B=3709, C=15593, A=unmeasured output

window 2026-10-25T08:24:35.000Z to 2026-10-25T08:51:41.000Z, 2026-10-25T08:53:44.000Z to 2026-10-25T08:59:26.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat B (harness codex, sessions 01a1721e-31e0-7901-a5d9-76d9a882fadd + 01a17229-bba5-76f0-9c72-2dad3bc54391):
  models gpt-6.1-sol
  effort medium
  turns 2
  calls 14
  average context per call 40095
  working minutes 2.1
  input_tokens 561324
  cached_input_tokens 521600
  output_tokens 3709
  reasoning_output_tokens 747

seat C (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-25T08-12-27-389Z_01a1721e-3f7d-71c0-a91f-0cd3b5d0a457.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-10-25T08-25-03-706Z_01a17229-c9d9-732d-b312-37d8a89920e5.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 3
  calls 17
  average context per call 29096
  working minutes 4.5
  input_tokens 36840
  output_tokens 15593
  cache_read_input_tokens 457792
  cache_creation_input_tokens 0
  reasoning_output_tokens 10200

seat A: usage unmeasured (/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c5240542-7ba1-4709-92d4-fe389686f65e.jsonl: field effort missing)

operator turns
  total operator wait 0.0 min
