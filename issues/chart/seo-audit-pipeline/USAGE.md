chart seo-audit-pipeline - operator wait 44.1 min, operator turns 1; A=107661, B=19419, D=48412, E=44875, C=unmeasured output

window 2026-11-18T20:51:26.000Z to 2026-11-18T21:35:46.194Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/cbbeeddf-618e-4955-99db-da81d63382ca.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 103
  average context per call 165613
  working minutes 44.1
  first turn in window 2026-11-18T20:50:51.506Z 44.1 min (opening reply was split across turns; not the whole map cost)
  input_tokens 212
  output_tokens 107661
  cache_read_input_tokens 16737087
  cache_creation_input_tokens 320839

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T20-52-41-132Z_dbf60602-5485-44f6-b432-2e22e4f0eb39.jsonl):
  models gpt-6.2-astra
  effort high
  turns 4
  calls 57
  average context per call 79811
  working minutes 11.6
  first turn in window 2026-11-18T20:52:44.307Z 6.1 min
  input_tokens 130030
  output_tokens 19419
  cache_read_input_tokens 4419200
  cache_creation_input_tokens 0
  reasoning_output_tokens 1237

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c2ce1df7-d9d8-43ed-b70d-edca428cdb8e.jsonl):
  models claude-fable-5-2
  effort medium
  turns 5
  calls 41
  average context per call 161903
  working minutes 8.2
  first turn in window 2026-11-18T20:52:47.447Z 3.4 min
  input_tokens 85
  output_tokens 48412
  cache_read_input_tokens 6435912
  cache_creation_input_tokens 202009

seat E (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T20-52-47-698Z_dce95c53-dbb4-4fd9-81ef-5f08f972c889.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 4
  calls 65
  average context per call 98445
  working minutes 13.4
  first turn in window 2026-11-18T20:52:48.513Z 4.4 min
  input_tokens 150361
  output_tokens 44875
  cache_read_input_tokens 6248564
  cache_creation_input_tokens 0
  reasoning_output_tokens 20861

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-18T20:50:51.506Z 44.1 min, output A=107661 B=19419 D=48412 E=44875
  total operator wait 44.1 min
