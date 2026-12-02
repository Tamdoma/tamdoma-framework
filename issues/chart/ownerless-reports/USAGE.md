chart ownerless-reports - operator wait 33.3 min, operator turns 9; A=128887, B=72608, C=unmeasured output

window 2026-12-01T12:48:19.000Z to 2026-12-01T12:51:13.000Z, 2026-12-01T12:56:44.000Z to 2026-12-01T12:57:23.000Z, 2026-12-01T12:58:07.000Z to 2026-12-01T14:34:55.000Z, 2026-12-01T14:37:26.000Z to 2026-12-01T14:38:26.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/85728cfd-4ac2-4ba0-a048-f1e5cc7dc0ea.jsonl + /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/82bdece8-3026-499e-b118-70aa9bcfee91.jsonl):
  models claude-opus-5-5
  effort high
  turns 9
  calls 147
  average context per call 170298
  working minutes 33.3
  first turn in window 2026-12-01T12:45:08.840Z 3.5 min (opening reply was split across turns; not the whole map cost)
  input_tokens 302
  output_tokens 128887
  cache_read_input_tokens 24630741
  cache_creation_input_tokens 402715

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/06cab3c9-d2be-4cac-bce3-6fdcb983a9dd.jsonl):
  models claude-fable-5-2
  effort medium
  turns 11
  calls 51
  average context per call 174902
  working minutes 14.1
  first turn in window 2026-12-01T12:48:33.975Z 1.8 min
  input_tokens 119
  output_tokens 72608
  cache_read_input_tokens 8559544
  cache_creation_input_tokens 360319

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-01T12:45:08.840Z 3.5 min, output A=15331 B=4560
  2026-12-01T12:57:42.393Z 2.0 min, output A=11780 B=7504
  2026-12-01T13:00:11.205Z 0.3 min, output A=1738 B=0
  2026-12-01T13:01:03.200Z 0.2 min, output A=773 B=955
  2026-12-01T13:01:55.554Z 0.3 min, output A=1793 B=4821
  2026-12-01T13:03:24.907Z 2.7 min, output A=1521 B=17907
  2026-12-01T13:38:33.104Z 0.1 min, output A=591 B=0
  2026-12-01T13:39:05.245Z 0.6 min, output A=3536 B=0
  2026-12-01T14:11:31.308Z 23.4 min, output A=94632 B=36861
  total operator wait 33.3 min
