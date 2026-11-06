chart home-about-formula - operator wait 12.8 min, operator turns 1; A=18302, B=12789, C=43362 output

window 2026-11-04T14:06:01.000Z to 2026-11-04T14:18:58.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 18bc70d0-f2b3-4e27-9814-97336048e14f):
  models claude-opus-5-5
  effort high
  turns 1
  calls 9
  average context per call 105675
  working minutes 12.8
  first turn in window 2026-11-04T11:55:24.105Z 12.8 min (opening reply was split across turns; not the whole map cost)
  input_tokens 23
  output_tokens 18302
  cache_read_input_tokens 915325
  cache_creation_input_tokens 35731

seat B (harness codex, sessions 01a1a6e1-6c82-73a1-8245-25aae738ed8f):
  models gpt-6.1-sol
  effort high
  turns 3
  calls 27
  average context per call 70806
  working minutes 7.3
  first turn in window 2026-11-04T14:06:11.976Z 3.4 min
  input_tokens 1911770
  cached_input_tokens 1839744
  output_tokens 12789
  reasoning_output_tokens 3046

seat C (harness claude, sessions b348ee10-46e9-4ae4-81b1-c7e40cb98c62):
  models claude-fable-5-1
  effort high
  turns 4
  calls 32
  average context per call 123765
  working minutes 10.2
  first turn in window 2026-11-04T14:05:54.310Z 0.0 min
  input_tokens 934
  output_tokens 43362
  cache_read_input_tokens 3833125
  cache_creation_input_tokens 126418

operator turns
  2026-11-04T11:55:24.105Z 12.8 min, output A=18302 B=12789 C=43362
  total operator wait 12.8 min
