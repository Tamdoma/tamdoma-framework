chart test-scratch - operator wait 377.0 min, operator turns 170; A=863671, B=295864, D=505515, C=unmeasured output

window 2026-10-14T07:17:07.000Z to 2026-10-15T07:57:37.186Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions cfe3f182-ee22-4083-abee-b4fb35991889):
  models claude-opus-5-5
  effort high
  turns 166
  assistant messages 1418
  working minutes 377.0
  first turn in window 2026-10-14T07:31:05.703Z 0.1 min
  input_tokens 3032
  output_tokens 863671
  cache_read_input_tokens 189488356
  cache_creation_input_tokens 2962750
  session cfe3f182-ee22-4083-abee-b4fb35991889 totalCostUSD 87.52687351999997 (whole-session figure; can include other charts)

seat B (harness codex, sessions 01a13539-de42-7a81-870f-9af07464b724):
  models gpt-6.1-sol, gpt-6-astra
  effort high
  turns 47
  working minutes 237.1
  first turn in window 2026-10-14T07:17:16.619Z 4.0 min
  input_tokens 91731400
  cached_input_tokens 89099392
  output_tokens 295864
  reasoning_output_tokens 110475
  total_tokens 92027264

seat D (harness claude, sessions 3a7ad4c2-f921-4101-8fa2-faa3ff603ff7):
  models claude-fable-5-1
  effort medium, high
  turns 46
  assistant messages 363
  working minutes 135.4
  first turn in window 2026-10-14T07:17:17.968Z 3.6 min (opening reply was split across turns; not the whole map cost)
  input_tokens 9776
  output_tokens 505515
  cache_read_input_tokens 47455395
  cache_creation_input_tokens 2453397

seat C: usage unmeasured (unknown harness pi)

operator turns
  2026-10-14T07:31:05.703Z 0.1 min, output A=712 B=0 D=0
  2026-10-14T07:32:05.527Z 6.4 min, output A=24179 B=0 D=0
  2026-10-14T07:41:13.188Z 0.2 min, output A=931 B=0 D=0
  2026-10-14T07:42:10.157Z 4.9 min, output A=15200 B=0 D=0
  2026-10-14T07:48:41.733Z 8.7 min, output A=10624 B=0 D=0
  2026-10-14T07:57:52.339Z 29.9 min, output A=26562 B=18299 D=24296
  2026-10-14T08:29:29.690Z 0.2 min, output A=1100 B=0 D=0
  2026-10-14T08:34:10.499Z 24.6 min, output A=52615 B=5868 D=21517
  2026-10-14T09:01:38.373Z 3.3 min, output A=14633 B=5 D=0
  2026-10-14T09:04:55.732Z 0.6 min, output A=1433 B=0 D=0
  2026-10-14T09:12:46.121Z 1.2 min, output A=3952 B=0 D=0
  2026-10-14T09:15:01.291Z 0.1 min, output A=170 B=0 D=0
  2026-10-14T09:16:42.867Z 0.0 min, output A=45 B=0 D=0
  2026-10-14T09:18:22.409Z 0.0 min, output A=43 B=0 D=0
  2026-10-14T09:19:01.685Z 0.0 min, output A=48 B=0 D=0
  2026-10-14T09:22:38.432Z 0.3 min, output A=1301 B=2018 D=0
  2026-10-14T09:24:23.394Z 1.0 min, output A=1992 B=497 D=0
  2026-10-14T09:25:24.607Z 0.0 min, output A=71 B=0 D=0
  2026-10-14T09:26:54.042Z 0.1 min, output A=231 B=0 D=0
  2026-10-14T09:27:03.444Z 0.2 min, output A=1397 B=4784 D=0
  2026-10-14T09:31:43.108Z 0.3 min, output A=1132 B=0 D=0
  2026-10-14T09:32:19.957Z 0.2 min, output A=1020 B=0 D=0
  2026-10-14T09:35:58.815Z 0.1 min, output A=109 B=0 D=0
  2026-10-14T09:38:23.663Z 0.1 min, output A=66 B=0 D=0
  2026-10-14T09:38:42.612Z 0.1 min, output A=46 B=0 D=0
  2026-10-14T09:38:46.007Z 1.4 min, output A=8142 B=2918 D=0
  2026-10-14T09:41:14.529Z 0.0 min, output A=37 B=1058 D=0
  2026-10-14T09:41:57.624Z 2.6 min, output A=3561 B=4528 D=0
  2026-10-14T09:46:22.204Z 0.0 min, output A=26 B=0 D=0
  2026-10-14T09:54:17.148Z 1.2 min, output A=5246 B=1386 D=0
  2026-10-14T09:56:17.839Z 0.3 min, output A=1147 B=1021 D=0
  2026-10-14T09:57:04.675Z 0.1 min, output A=28 B=2738 D=0
  2026-10-14T09:58:48.017Z 1.3 min, output A=3902 B=2627 D=0
  2026-10-14T10:01:34.221Z 0.1 min, output A=343 B=291 D=0
  2026-10-14T10:02:16.695Z 0.1 min, output A=532 B=0 D=0
  2026-10-14T10:02:53.336Z 0.2 min, output A=742 B=271 D=0
  2026-10-14T10:03:10.609Z 0.2 min, output A=1085 B=2392 D=0
  2026-10-14T10:08:23.829Z 0.0 min, output A=32 B=1721 D=0
  2026-10-14T10:10:46.503Z 0.0 min, output A=110 B=2439 D=0
  2026-10-14T10:15:16.784Z 0.0 min, output A=41 B=167 D=0
  2026-10-14T10:15:31.267Z 2.8 min, output A=13435 B=2951 D=0
  2026-10-14T10:20:42.906Z 0.5 min, output A=2295 B=568 D=0
  2026-10-14T10:21:36.707Z 3.6 min, output A=6028 B=2940 D=7591
  2026-10-14T10:28:22.969Z 0.5 min, output A=2225 B=931 D=0
  2026-10-14T10:30:53.365Z 3.8 min, output A=15665 B=3053 D=11005
  2026-10-14T10:34:44.415Z 0.1 min, output A=439 B=402 D=5108
  2026-10-14T10:36:57.974Z 0.1 min, output A=80 B=0 D=0
  2026-10-14T10:41:10.345Z 1.7 min, output A=3994 B=0 D=0
  2026-10-14T10:42:55.033Z 0.2 min, output A=727 B=0 D=0
  2026-10-14T10:44:35.721Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 D=0
  2026-10-14T10:44:35.766Z 0.2 min, output A=797 B=0 D=0
  2026-10-14T10:45:26.917Z 0.2 min, output A=589 B=0 D=0
  2026-10-14T10:46:05.938Z 0.3 min, output A=1147 B=0 D=0
  2026-10-14T10:48:04.210Z 0.5 min, output A=470 B=0 D=0
  2026-10-14T10:49:01.111Z 0.1 min, output A=225 B=0 D=0
  2026-10-14T10:49:31.956Z 0.4 min, output A=1917 B=0 D=0
  2026-10-14T10:50:40.887Z 0.5 min, output A=2331 B=0 D=0
  2026-10-14T10:52:49.488Z 1.5 min, output A=6780 B=14833 D=13857
  2026-10-14T11:06:21.088Z 1.0 min, output A=4242 B=0 D=0
  2026-10-14T11:08:27.047Z 0.5 min, output A=2397 B=0 D=0
  2026-10-14T11:12:52.807Z 0.6 min, output A=2538 B=5323 D=15832
  2026-10-14T11:19:06.249Z 0.3 min, output A=897 B=1831 D=7900
  2026-10-14T11:21:56.186Z 1.3 min, output A=6078 B=2239 D=0
  2026-10-14T11:29:42.434Z 0.4 min, output A=1966 B=0 D=0
  2026-10-14T11:33:56.789Z 0.1 min, output A=193 B=0 D=0
  2026-10-14T11:37:19.011Z 0.2 min, output A=576 B=0 D=0
  2026-10-14T11:38:41.784Z 0.4 min, output A=1980 B=0 D=0
  2026-10-14T11:42:26.547Z 0.2 min, output A=851 B=0 D=0
  2026-10-14T11:43:03.104Z 0.9 min, output A=4415 B=0 D=0
  2026-10-14T11:50:23.058Z 1.1 min, output A=4522 B=0 D=0
  2026-10-14T11:52:45.512Z 0.0 min, output A=57 B=0 D=0
  2026-10-14T11:55:27.514Z 0.0 min, output A=71 B=0 D=0
  2026-10-14T11:56:17.346Z 0.8 min, output A=3299 B=6876 D=13120
  2026-10-14T12:11:09.289Z 0.4 min, output A=1988 B=0 D=0
  2026-10-14T12:13:41.706Z 0.0 min, output A=53 B=0 D=0
  2026-10-14T12:15:33.091Z 0.7 min, output A=1512 B=0 D=0
  2026-10-14T12:17:49.393Z 0.0 min, output A=55 B=0 D=0
  2026-10-14T12:20:35.757Z 0.5 min, output A=2013 B=0 D=0
  2026-10-14T12:23:49.689Z 0.5 min, output A=1713 B=0 D=0
  2026-10-14T12:28:36.265Z 0.0 min, output A=53 B=0 D=0
  2026-10-14T12:37:31.240Z 0.2 min, output A=728 B=0 D=0
  2026-10-14T12:38:16.268Z 0.4 min, output A=1835 B=0 D=0
  2026-10-14T12:44:28.360Z 1.7 min, output A=2729 B=0 D=0
  2026-10-14T12:46:25.110Z 0.3 min, output A=1692 B=0 D=0
  2026-10-14T12:46:43.714Z 1.8 min, output A=4906 B=0 D=0
  2026-10-14T12:49:12.969Z 0.4 min, output A=1722 B=0 D=0
  2026-10-14T12:54:48.655Z 1.5 min, output A=6695 B=2511 D=9063
  2026-10-14T12:57:48.960Z 0.9 min, output A=1697 B=1705 D=2083
  2026-10-14T12:58:56.896Z 0.0 min, output A=74 B=5205 D=22039
  2026-10-14T13:05:19.817Z 3.9 min, output A=1611 B=3135 D=762
  2026-10-14T13:11:41.578Z 5.2 min, output A=22053 B=0 D=0
  2026-10-14T13:18:15.503Z 1.3 min, output A=5168 B=0 D=0
  2026-10-14T13:19:43.152Z 0.1 min, output A=449 B=0 D=0
  2026-10-14T13:25:41.822Z 0.6 min, output A=2929 B=0 D=0
  2026-10-14T13:35:59.085Z 0.2 min, output A=912 B=0 D=0
  2026-10-14T13:36:40.570Z 0.5 min, output A=2148 B=0 D=0
  2026-10-14T13:41:41.182Z 0.4 min, output A=1401 B=0 D=0
  2026-10-14T13:42:08.486Z 0.4 min, output A=1258 B=0 D=0
  2026-10-14T13:42:31.639Z 0.3 min, output A=769 B=0 D=0
  2026-10-14T13:44:25.273Z 0.6 min, output A=2035 B=0 D=0
  2026-10-14T13:47:40.672Z 0.3 min, output A=937 B=0 D=0
  2026-10-14T13:50:24.710Z 0.2 min, output A=456 B=0 D=0
  2026-10-14T13:54:22.632Z 0.4 min, output A=1680 B=0 D=0
  2026-10-14T13:55:34.778Z 0.3 min, output A=1404 B=0 D=0
  2026-10-14T13:55:55.409Z 0.4 min, output A=1604 B=0 D=0
  2026-10-14T13:56:24.236Z 1.0 min, output A=4936 B=1157 D=4829
  2026-10-14T13:58:09.967Z 0.1 min, output A=339 B=2079 D=5378
  2026-10-14T13:59:14.851Z 0.3 min, output A=1400 B=9459 D=13662
  2026-10-14T14:04:42.214Z 2.6 min, output A=5803 B=4413 D=6521
  2026-10-14T14:09:04.409Z 0.5 min, output A=2704 B=0 D=0
  2026-10-14T14:09:58.495Z 5.2 min, output A=20284 B=1048 D=0
  2026-10-14T14:16:08.185Z 2.5 min, output A=6218 B=3669 D=0
  2026-10-14T14:18:38.406Z 0.2 min, output A=850 B=72 D=0
  2026-10-14T14:28:02.866Z 2.1 min, output A=5164 B=0 D=0
  2026-10-14T14:32:10.831Z 0.2 min, output A=1102 B=0 D=0
  2026-10-14T14:32:49.618Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 D=0
  2026-10-14T14:34:05.259Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 D=0
  2026-10-14T14:34:20.270Z 1.1 min, output A=5040 B=0 D=0
  2026-10-14T14:37:38.336Z 0.0 min, output A=28 B=0 D=0
  2026-10-14T14:38:28.497Z 0.2 min, output A=672 B=0 D=0
  2026-10-14T14:39:25.796Z 0.2 min, output A=942 B=0 D=0
  2026-10-14T14:39:56.035Z 5.5 min, output A=6445 B=5260 D=18824
  2026-10-14T14:45:28.724Z 1.6 min, output A=6654 B=10599 D=0
  2026-10-14T14:52:18.942Z 3.4 min, output A=12357 B=632 D=151
  2026-10-14T14:55:50.139Z 0.6 min, output A=2762 B=2445 D=6284
  2026-10-14T14:57:36.665Z 3.4 min, output A=7020 B=1680 D=0
  2026-10-14T15:01:13.848Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 D=0
  2026-10-14T15:01:13.850Z 0.4 min, output A=2531 B=84 D=0
  2026-10-14T15:01:40.603Z 9.7 min, output A=14113 B=0 D=0
  2026-10-14T15:11:22.320Z 12.7 min, output A=13651 B=0 D=0
  2026-10-14T15:24:23.560Z 0.2 min, output A=1031 B=0 D=0
  2026-10-14T15:24:52.850Z 2.7 min, output A=5800 B=0 D=0
  2026-10-14T15:36:27.265Z 18.6 min, output A=8299 B=0 D=0
  2026-10-14T15:55:03.398Z 2.0 min, output A=4095 B=0 D=0
  2026-10-14T16:05:32.407Z 1.1 min, output A=2575 B=0 D=0
  2026-10-14T16:28:49.019Z 0.9 min, output A=3126 B=0 D=0
  2026-10-14T16:40:52.528Z 0.8 min, output A=3441 B=0 D=0
  2026-10-14T16:42:25.313Z 1.7 min, output A=5887 B=0 D=0
  2026-10-14T16:45:29.561Z 0.9 min, output A=4529 B=0 D=0
  2026-10-14T16:46:23.912Z 0.4 min, output A=1695 B=0 D=0
  2026-10-14T16:47:04.032Z 0.3 min, output A=1165 B=1722 D=4042
  2026-10-14T16:48:15.688Z 0.4 min, output A=677 B=12398 D=27486
  2026-10-14T17:06:08.630Z 0.4 min, output A=1937 B=0 D=0
  2026-10-14T17:10:30.842Z 0.5 min, output A=2734 B=0 D=0
  2026-10-14T17:11:10.739Z 0.9 min, output A=4175 B=10201 D=24378
  2026-10-14T17:17:43.883Z 1.2 min, output A=5740 B=8089 D=0
  2026-10-14T17:25:35.439Z 1.7 min, output A=5993 B=0 D=0
  2026-10-14T17:28:46.624Z 0.4 min, output A=2066 B=0 D=0
  2026-10-14T17:31:28.659Z 25.6 min, output A=82051 B=0 D=0
  2026-10-14T17:59:56.357Z 0.4 min, output A=1800 B=0 D=0
  2026-10-14T18:02:57.866Z 4.9 min, output A=16587 B=0 D=0
  2026-10-14T18:09:20.847Z 1.2 min, output A=6003 B=0 D=0
  2026-10-14T18:20:02.301Z 4.8 min, output A=9817 B=0 D=0
  2026-10-14T18:26:50.731Z 2.9 min, output A=7128 B=0 D=0
  2026-10-14T18:37:20.532Z 0.5 min, output A=1343 B=0 D=0
  2026-10-14T18:37:53.094Z 7.9 min, output A=6629 B=0 D=0
  2026-10-14T18:47:14.343Z 0.6 min, output A=3071 B=0 D=0
  2026-10-14T18:49:01.571Z 1.3 min, output A=1623 B=0 D=0
  2026-10-14T19:08:45.510Z 4.8 min, output A=8818 B=0 D=0
  2026-10-14T19:28:46.191Z 5.9 min, output A=10568 B=0 D=0
  2026-10-14T19:48:45.333Z 3.5 min, output A=4542 B=0 D=0
  2026-10-14T20:08:45.589Z 12.2 min, output A=16384 B=0 D=0
  2026-10-14T20:22:48.524Z 20.0 min, output A=20151 B=0 D=11144
  2026-10-14T20:45:17.824Z 16.4 min, output A=44736 B=0 D=0
  2026-10-14T21:06:22.486Z 0.5 min, output A=2687 B=0 D=0
  2026-10-14T21:08:44.200Z 1.5 min, output A=8153 B=0 D=0
  2026-10-14T21:13:20.574Z 21.8 min, output A=29785 B=9411 D=29459
  2026-10-14T21:37:29.989Z 0.2 min, output A=1475 B=0 D=0
  2026-10-14T21:39:30.568Z 8.6 min, output A=13278 B=5087 D=15658
  2026-10-14T21:50:10.292Z 3.4 min, output A=18233 B=89320 D=167740
  total operator wait 377.0 min
