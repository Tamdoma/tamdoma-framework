chart fresh-domain-retry - operator wait 23.2 min, operator turns 1; A=49527, B=25309, C=unmeasured output

window 2026-11-28T18:27:36.000Z to 2026-11-28T18:50:56.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fae75519-4a90-4811-b279-2c4d5bb729e4.jsonl):
  models claude-opus-5-5
  effort high
  turns 1
  calls 61
  average context per call 172552
  working minutes 23.2
  first turn in window 2026-11-28T18:27:05.823Z 23.2 min
  input_tokens 127
  output_tokens 49527
  cache_read_input_tokens 10416750
  cache_creation_input_tokens 108800

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/4de5d352-21b8-4d7c-ae1d-b66aa7183b6f.jsonl):
  models claude-fable-5-2
  effort medium
  turns 4
  calls 21
  average context per call 111714
  working minutes 4.4
  first turn in window 2026-11-28T18:29:15.270Z 2.2 min
  input_tokens 44
  output_tokens 25309
  cache_read_input_tokens 2226109
  cache_creation_input_tokens 119851

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-11-28T18:27:05.823Z 23.2 min, output A=49527 B=25309
  total operator wait 23.2 min
