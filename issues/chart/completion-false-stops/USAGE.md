chart completion-false-stops - operator wait 51.1 min, operator turns 1; A=72539, B=22524, D=31755, E=27210, C=unmeasured output

window 2026-11-18T17:46:05.000Z to 2026-11-18T18:37:19.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0acc0699-0d3c-4d10-8ed9-ad6b833576fc.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 74
  average context per call 183860
  working minutes 51.1
  first turn in window 2026-11-18T17:42:13.484Z 51.1 min (opening reply was split across turns; not the whole map cost)
  input_tokens 158
  output_tokens 72539
  cache_read_input_tokens 13363234
  cache_creation_input_tokens 242241

seat B (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T17-47-06-305Z_dde7189b-314c-476b-bfa1-ce4c13edabd8.jsonl):
  models gpt-6.2-astra
  effort high
  turns 3
  calls 69
  average context per call 84974
  working minutes 14.1
  first turn in window 2026-11-18T17:47:07.162Z 9.6 min
  input_tokens 150412
  output_tokens 22524
  cache_read_input_tokens 5712768
  cache_creation_input_tokens 0
  reasoning_output_tokens 1954

seat D (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/8c7693c5-34eb-4a20-9d29-5c63feb90a17.jsonl):
  models claude-fable-5-2
  effort medium
  turns 3
  calls 37
  average context per call 102918
  working minutes 5.8
  first turn in window 2026-11-18T17:47:09.980Z 3.3 min
  input_tokens 74
  output_tokens 31755
  cache_read_input_tokens 3652010
  cache_creation_input_tokens 155895

seat E (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-11-18T17-47-10-276Z_38e2a6b8-e82e-4661-b844-0af88e9a7b8a.jsonl):
  models muse-wonder-full-1.0-contributor
  effort high
  turns 3
  calls 49
  average context per call 57540
  working minutes 9.0
  first turn in window 2026-11-18T17:47:11.046Z 5.2 min
  input_tokens 105784
  output_tokens 27210
  cache_read_input_tokens 2713664
  cache_creation_input_tokens 0
  reasoning_output_tokens 13080

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-18T17:42:13.484Z 51.1 min, output A=72539 B=22524 D=31755 E=27210
  total operator wait 51.1 min
