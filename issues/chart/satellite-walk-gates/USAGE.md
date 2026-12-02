chart satellite-walk-gates - operator wait 25.4 min, operator turns 1; A=71072, C=40894, B=unmeasured output

window 2026-12-02T08:21:00.000Z to 2026-12-02T08:46:31.724Z (open)

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1aba472b-3236-4750-a83d-0d33861b0865.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 78
  average context per call 185022
  working minutes 25.4
  first turn in window 2026-12-02T08:20:39.247Z 25.4 min (opening reply was split across turns; not the whole map cost)
  input_tokens 164
  output_tokens 71072
  cache_read_input_tokens 14175623
  cache_creation_input_tokens 255965

seat C (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/670960e6-664a-4657-9ec8-7d754bef3c8b.jsonl):
  models claude-fable-5-2
  effort medium
  turns 5
  calls 41
  average context per call 144814
  working minutes 7.2
  first turn in window 2026-12-02T08:24:43.263Z 4.2 min
  input_tokens 85
  output_tokens 40894
  cache_read_input_tokens 5763048
  cache_creation_input_tokens 174222

seat B: usage unmeasured (unknown harness agy)

operator turns
  2026-12-02T08:20:39.247Z 25.4 min, output A=71072 C=40894
  total operator wait 25.4 min
