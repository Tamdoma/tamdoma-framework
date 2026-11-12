chart network-distinct-values - operator wait 91.9 min, operator turns 8; A=246471, B=76786 output

window 2026-11-10T10:42:47.000Z to 2026-11-10T14:48:52.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/86b5604a-2353-4dfb-849b-2b42ee9fb4e4.jsonl):
  models claude-fable-5-2
  effort high
  turns 8
  calls 136
  average context per call 176834
  working minutes 91.9
  first turn in window 2026-11-10T10:42:03.594Z 19.0 min
  input_tokens 275
  output_tokens 246471
  cache_read_input_tokens 23232233
  cache_creation_input_tokens 816883

seat B (harness codex, sessions /home/ivan/.codex/sessions/2026/11/10/rollout-2026-11-10T11-44-04-01a1c50e-cfbe-7f61-96d8-aef86d8fd427.jsonl):
  models gpt-6.1-sol
  effort high
  turns 8
  calls 94
  average context per call 232907
  working minutes 43.6
  first turn in window 2026-11-10T10:44:04.821Z 10.2 min
  input_tokens 21893212
  cached_input_tokens 21576704
  output_tokens 76786
  reasoning_output_tokens 26550

operator turns
  2026-11-10T10:42:03.594Z 19.0 min, output A=44126 B=29129
  2026-11-10T11:45:06.571Z 21.2 min, output A=40794 B=18420
  2026-11-10T13:38:51.679Z 0.4 min, output A=2115 B=0
  2026-11-10T13:42:23.014Z 14.3 min, output A=34624 B=12204
  2026-11-10T13:57:17.303Z 0.3 min, output A=1640 B=0
  2026-11-10T14:00:52.780Z 0.5 min, output A=1421 B=0
  2026-11-10T14:04:19.397Z 19.1 min, output A=92695 B=0
  2026-11-10T14:31:40.554Z 17.0 min, output A=29056 B=17033
  total operator wait 91.9 min
