chart worktree-isolation - operator wait 124.5 min, operator turns 43; A=223267, B=109824, C=281271 output

window 2026-10-10T13:33:48.000Z to 2026-10-10T21:08:58.985Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions 006b0531-2aa9-4ec4-a3c3-e42f9bee0450):
  models claude-opus-5-5
  effort medium
  turns 43
  assistant messages 232
  working minutes 124.5
  first turn in window 2026-10-10T13:41:18.363Z 0.2 min
  input_tokens 474
  output_tokens 223267
  cache_read_input_tokens 32227959
  cache_creation_input_tokens 766428

seat B (harness codex, sessions 01a12490-2041-7dc1-9f01-cf94bb25bd36):
  models gpt-6.1-sol
  effort medium
  turns 21
  working minutes 65.9
  first turn in window 2026-10-10T13:33:49.122Z 4.1 min
  input_tokens 22213226
  cached_input_tokens 21457024
  output_tokens 109824
  reasoning_output_tokens 23609
  total_tokens 22323050

seat C (harness claude, sessions 9a69cfdb-ea1e-4b82-8024-78de4341d326):
  models claude-fable-5-1
  effort high
  turns 19
  assistant messages 180
  working minutes 84.6
  first turn in window 2026-10-10T13:48:48.221Z 6.7 min
  input_tokens 5100
  output_tokens 281271
  cache_read_input_tokens 23757065
  cache_creation_input_tokens 1032277

operator turns
  2026-10-10T13:41:18.363Z 0.2 min, output A=974 B=0 C=0
  2026-10-10T13:44:23.853Z 1.2 min, output A=5544 B=0 C=0
  2026-10-10T13:48:16.185Z 10.0 min, output A=14624 B=13044 C=31130
  2026-10-10T13:58:19.499Z 13.5 min, output A=21618 B=10613 C=29583
  2026-10-10T15:51:57.772Z 0.4 min, output A=1815 B=0 C=0
  2026-10-10T15:53:17.612Z 25.3 min, output A=24759 B=20462 C=72850
  2026-10-10T16:35:52.518Z 0.3 min, output A=1703 B=0 C=0
  2026-10-10T16:36:58.776Z 3.8 min, output A=2979 B=0 C=0
  2026-10-10T16:41:11.907Z 0.2 min, output A=1015 B=0 C=0
  2026-10-10T16:41:53.457Z 0.1 min, output A=554 B=0 C=0
  2026-10-10T16:42:59.195Z 0.2 min, output A=505 B=0 C=0
  2026-10-10T16:46:46.907Z 0.2 min, output A=752 B=0 C=0
  2026-10-10T16:47:15.750Z 0.2 min, output A=733 B=0 C=0
  2026-10-10T16:48:07.932Z 0.1 min, output A=293 B=0 C=0
  2026-10-10T16:48:35.785Z 0.1 min, output A=604 B=0 C=0
  2026-10-10T16:50:07.893Z 1.2 min, output A=3807 B=0 C=0
  2026-10-10T16:52:11.988Z 0.2 min, output A=861 B=0 C=0
  2026-10-10T16:53:08.652Z 4.9 min, output A=7853 B=4001 C=6865
  2026-10-10T16:58:15.196Z 0.3 min, output A=1519 B=0 C=0
  2026-10-10T17:00:13.240Z 1.6 min, output A=1768 B=0 C=0
  2026-10-10T17:02:05.650Z 0.1 min, output A=607 B=0 C=0
  2026-10-10T17:02:35.712Z 10.1 min, output A=16212 B=9497 C=26478
  2026-10-10T17:14:00.713Z 0.3 min, output A=1917 B=0 C=0
  2026-10-10T17:15:34.674Z 12.5 min, output A=15066 B=11317 C=32700
  2026-10-10T17:28:33.050Z 0.3 min, output A=1725 B=0 C=0
  2026-10-10T17:29:06.133Z 0.2 min, output A=1372 B=0 C=0
  2026-10-10T17:29:40.715Z 4.8 min, output A=7800 B=7519 C=15416
  2026-10-10T17:35:18.443Z 7.0 min, output A=9602 B=7030 C=18124
  2026-10-10T17:42:41.337Z 0.2 min, output A=1130 B=0 C=0
  2026-10-10T17:48:34.351Z 0.2 min, output A=745 B=0 C=0
  2026-10-10T17:49:13.529Z 1.9 min, output A=6470 B=0 C=0
  2026-10-10T17:54:03.262Z 0.1 min, output A=379 B=0 C=0
  2026-10-10T17:57:47.920Z 0.5 min, output A=2921 B=0 C=0
  2026-10-10T17:58:56.581Z 6.7 min, output A=11802 B=8406 C=22128
  2026-10-10T20:12:24.750Z 0.2 min, output A=969 B=0 C=0
  2026-10-10T20:13:42.571Z 0.3 min, output A=1705 B=0 C=0
  2026-10-10T20:14:29.347Z 0.8 min, output A=4373 B=0 C=0
  2026-10-10T20:22:47.902Z 1.8 min, output A=10080 B=0 C=0
  2026-10-10T20:27:30.679Z 0.1 min, output A=343 B=0 C=0
  2026-10-10T20:27:37.041Z 11.2 min, output A=12339 B=9184 C=25997
  2026-10-10T20:40:53.578Z 0.8 min, output A=2922 B=0 C=0
  2026-10-10T21:01:07.922Z 0.1 min, output A=597 B=0 C=0
  2026-10-10T21:08:43.942Z 0.2 min, output A=992 B=0 C=0
  total operator wait 124.5 min
