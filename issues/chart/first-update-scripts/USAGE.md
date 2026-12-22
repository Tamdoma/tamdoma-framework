chart first-update-scripts - operator wait 11.6 min, operator turns 1; A=28767 (subagents 0), B=10753 (subagents unmeasured) output

window 2026-12-16T14:41:20.000Z to 2026-12-16T14:53:12.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/3524a985-c0e4-4deb-9ee2-dec9c389d003.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 18
  average context per call 192428
  working minutes 11.6
  first turn in window 2026-12-16T14:40:49.805Z 11.6 min
  input_tokens 32
  output_tokens 28767
  cache_read_input_tokens 3318548
  cache_creation_input_tokens 145130
  subagents calls 0, input_tokens 0, output_tokens 0, cache_read_input_tokens 0, cache_creation_input_tokens 0

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-composition-refs--/2026-12-16T14-34-30-179Z_b69761cd-6b50-4f7e-94b6-e73ec3d1e522.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-16T14-43-37-708Z_d5ffa0e5-408f-471f-84e5-1d14eea1de4d.jsonl + /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-16T14-51-37-947Z_52c0eb81-06b2-4672-b790-a7aa1d893526.jsonl):
  models gpt-6.3-astra
  effort high
  turns 3
  calls 41
  average context per call 50885
  working minutes 6.5
  input_tokens 111739
  output_tokens 10753
  cache_read_input_tokens 1974536
  cache_creation_input_tokens 0
  reasoning_output_tokens 1199
  subagents unmeasured (pi)

operator turns
  2026-12-16T14:40:49.805Z 11.6 min, output A=28767 B=10753
  total operator wait 11.6 min
