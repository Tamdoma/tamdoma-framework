chart framework-speed-wins - operator wait 11.1 min, operator turns 15; A=56457, B=221714, D=42093, C=unmeasured output

window 2026-12-06T08:33:57.000Z to 2026-12-06T09:24:14.373Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fc6b10e2-6347-449d-828b-362961d6ef3e.jsonl):
  models claude-opus-5-5
  effort high
  turns 15
  calls 73
  average context per call 245475
  working minutes 11.1
  first turn in window 2026-12-06T08:33:01.425Z 1.6 min
  input_tokens 168
  output_tokens 56457
  cache_read_input_tokens 17820104
  cache_creation_input_tokens 99432

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f4aeb62e-524a-43fd-8d63-dc7e0b854ac2.jsonl):
  models claude-fable-5-2
  effort xhigh
  turns 5
  calls 154
  average context per call 191691
  working minutes 37.3
  first turn in window 2026-12-06T08:34:24.809Z 17.8 min
  input_tokens 303
  output_tokens 221714
  cache_read_input_tokens 28932555
  cache_creation_input_tokens 587515

seat D (harness pi, sessions /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-06T08-34-28-723Z_4d875889-e372-4fc0-9127-25ef9cc69566.jsonl):
  models gpt-6.2-astra
  effort xhigh
  turns 5
  calls 148
  average context per call 124111
  working minutes 28.5
  first turn in window 2026-12-06T08:34:33.788Z 19.6 min
  input_tokens 306468
  output_tokens 42093
  cache_read_input_tokens 18061952
  cache_creation_input_tokens 0
  reasoning_output_tokens 8694

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-06T08:33:01.425Z 1.6 min, output A=9128 B=101865 D=25793
  2026-12-06T08:52:04.006Z 0.1 min, output A=281 B=756 D=3095
  2026-12-06T08:54:03.528Z 0.1 min, output A=249 B=0 D=56
  2026-12-06T08:57:31.503Z 1.4 min, output A=8932 B=15966 D=4007
  2026-12-06T09:01:29.140Z 0.1 min, output A=290 B=2719 D=1127
  2026-12-06T09:01:57.836Z 0.1 min, output A=359 B=41126 D=53
  2026-12-06T09:08:19.560Z 0.7 min, output A=4263 B=5025 D=1246
  2026-12-06T09:09:59.605Z 0.2 min, output A=595 B=7063 D=54
  2026-12-06T09:10:51.877Z 2.0 min, output A=12203 B=11614 D=2559
  2026-12-06T09:14:09.750Z 0.1 min, output A=450 B=784 D=54
  2026-12-06T09:14:30.723Z 0.1 min, output A=433 B=18515 D=0
  2026-12-06T09:17:21.465Z 3.6 min, output A=13026 B=12585 D=3245
  2026-12-06T09:22:45.052Z 0.1 min, output A=312 B=2325 D=749
  2026-12-06T09:23:11.541Z 0.2 min, output A=898 B=871 D=55
  2026-12-06T09:23:22.433Z 0.8 min, output A=5038 B=500 D=0
  total operator wait 11.1 min
