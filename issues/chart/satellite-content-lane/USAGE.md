chart satellite-content-lane - operator wait 48.9 min, operator turns 1; A=104992, B=unmeasured, C=unmeasured output

window 2026-11-25T16:07:19.000Z to 2026-11-25T16:56:20.999Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7f18027f-2941-4e63-a605-3acf709c199f.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 114
  average context per call 173169
  working minutes 48.9
  first turn in window 2026-11-25T16:06:52.121Z 48.9 min (opening reply was split across turns; not the whole map cost)
  input_tokens 234
  output_tokens 104992
  cache_read_input_tokens 19360629
  cache_creation_input_tokens 380376

seat B: usage unmeasured (unknown harness agy)
seat C: usage unmeasured (/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-25T16-08-30-004Z_f6c1cfc8-b656-45f1-902c-e00e788084cd.jsonl: field message.usage.reasoning missing)

operator turns
  2026-11-25T16:06:52.121Z 48.9 min, output A=104992
  total operator wait 48.9 min
