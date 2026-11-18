chart site-output-signal - operator wait 70.6 min, operator turns 1; A=116010, B=28566, D=63514, E=43949, C=unmeasured output

window 2026-11-18T11:31:44.000Z to 2026-11-18T12:42:26.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0acc0699-0d3c-4d10-8ed9-ad6b833576fc.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 124
  average context per call 168616
  working minutes 70.6
  first turn in window 2026-11-18T11:30:58.506Z 70.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 266
  output_tokens 116010
  cache_read_input_tokens 20560797
  cache_creation_input_tokens 347375

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T11-32-42-179Z_a18ed580-b38e-4615-8b16-77f2f869598a.jsonl):
  models gpt-6.2-astra
  effort high
  turns 6
  calls 76
  average context per call 84291
  working minutes 19.3
  first turn in window 2026-11-18T11:32:44.844Z 6.0 min
  input_tokens 288120
  output_tokens 28566
  cache_read_input_tokens 6118016
  cache_creation_input_tokens 0
  reasoning_output_tokens 4220

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/dc857c6e-e4ff-4a05-9d12-b1e77aa247ed.jsonl):
  models claude-fable-5-2
  effort medium
  turns 7
  calls 46
  average context per call 144003
  working minutes 11.7
  first turn in window 2026-11-18T11:32:49.060Z 2.7 min
  input_tokens 97
  output_tokens 63514
  cache_read_input_tokens 6435381
  cache_creation_input_tokens 188644

seat E (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T11-32-49-310Z_ef0e3acc-8b27-4f84-bdcd-36fe3ea31670.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 6
  calls 57
  average context per call 73036
  working minutes 34.3
  first turn in window 2026-11-18T11:32:50.073Z 12.1 min
  input_tokens 111876
  output_tokens 43949
  cache_read_input_tokens 4051156
  cache_creation_input_tokens 0
  reasoning_output_tokens 18290

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-18T11:30:58.506Z 70.6 min, output A=116010 B=28566 D=63514 E=43949
  total operator wait 70.6 min
