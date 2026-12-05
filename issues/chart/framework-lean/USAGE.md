chart framework-lean - operator wait 49.8 min, operator turns 23; A=94890, B=200261, C=unmeasured output

window 2026-12-03T10:03:01.000Z to 2026-12-03T18:47:47.000Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e6f49d59-88f1-43b8-a9fa-b30e93354129.jsonl):
  models claude-opus-5-5
  effort medium, high
  turns 20
  calls 132
  average context per call 218170
  working minutes 49.8
  first turn in window 2026-12-03T10:02:50.820Z 1.5 min
  input_tokens 304
  output_tokens 94890
  cache_read_input_tokens 27955208
  cache_creation_input_tokens 842875

seat B (harness claude, sessions /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0c4f08f7-24bd-4808-b563-592e90c97590.jsonl):
  models claude-fable-5-2
  effort high
  turns 7
  calls 91
  average context per call 232079
  working minutes 49.1
  first turn in window 2026-12-03T10:05:16.892Z 10.4 min
  input_tokens 177
  output_tokens 200261
  cache_read_input_tokens 20247526
  cache_creation_input_tokens 871480

seat C: usage unmeasured (unknown harness agy)

operator turns
  2026-12-03T10:02:50.820Z 1.5 min, output A=9123 B=0
  2026-12-03T10:04:57.710Z 7.7 min, output A=9618 B=25777
  2026-12-03T10:14:11.625Z 12.1 min, output A=4809 B=26172
  2026-12-03T10:27:13.818Z 0.1 min, output A=653 B=0
  2026-12-03T10:27:23.021Z 0.1 min, output A=497 B=2660
  2026-12-03T10:27:35.788Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=2323
  2026-12-03T10:28:32.515Z 0.5 min, output A=2800 B=9434
  2026-12-03T10:29:21.760Z 0.3 min, output A=1749 B=1629
  2026-12-03T10:30:35.908Z 0.1 min, output A=673 B=12485
  2026-12-03T10:32:14.711Z 11.5 min, output A=8890 B=7650
  2026-12-03T10:43:52.979Z 0.4 min, output A=2306 B=0
  2026-12-03T10:48:51.118Z 8.0 min, output A=19778 B=27211
  2026-12-03T10:58:17.838Z 2.1 min, output A=2390 B=15990
  2026-12-03T11:01:29.671Z 1.5 min, output A=8711 B=37756
  2026-12-03T11:08:17.533Z 1.1 min, output A=6085 B=9668
  2026-12-03T11:09:48.098Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0
  2026-12-03T11:10:16.651Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0
  2026-12-03T11:10:17.085Z 0.3 min, output A=1386 B=1799
  2026-12-03T11:13:29.331Z 0.0 min, output A=120 B=12137
  2026-12-03T11:16:59.732Z 0.2 min, output A=1142 B=5819
  2026-12-03T11:18:00.552Z 1.1 min, output A=6724 B=1751
  2026-12-03T18:44:23.783Z 0.3 min, output A=1906 B=0
  2026-12-03T18:46:49.176Z 1.0 min, output A=5908 B=0
  total operator wait 49.8 min
