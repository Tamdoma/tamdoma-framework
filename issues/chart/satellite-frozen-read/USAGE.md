chart satellite-frozen-read - operator wait 1271.7 min, operator turns 196; A=3979208, B=992779, C=834882 output

legacy window 2026-10-10T06:46:48.000Z to 2026-10-17T23:04:00.785Z

- window tokens and minutes show that usage and elapsed time changed; they do not show that dollar cost fell.
- a whole-session dollar figure covers the whole session and can include other charts' work; it is not this chart's cost.
- subagent usage is not counted.
- a turn runs from an operator message to the end of the reply before the next operator message; a codex turn runs from task_started to task_complete; operator wait is the sum of completed operator-turn spans.

seat A (harness claude, sessions dec5b539-0862-43c9-9541-1d91de24cb20 + 773ba851-3d2f-4491-861b-1432f9e5c45a):
  models claude-opus-5-5
  effort medium, xhigh, high
  turns 186
  calls 3286
  average context per call 146888
  working minutes 1271.7
  first turn in window 2026-10-10T06:46:45.714Z 15.8 min
  input_tokens 6698
  output_tokens 3979208
  cache_read_input_tokens 470127392
  cache_creation_input_tokens 12541362
  session dec5b539-0862-43c9-9541-1d91de24cb20 totalCostUSD 8.142879400000002 (whole-session figure; can include other charts)

seat B (harness codex, sessions 01a11bfb-95cd-77b0-8e58-e94fb28e383c + 01a12490-2041-7dc1-9f01-cf94bb25bd36 + 01a13578-96c9-7ec3-b4f7-6adfe5193e3c + 01a14ad0-9af1-7b03-828a-abef37155db7):
  models gpt-6.1-sol, gpt-6-astra
  effort medium, high
  turns 200
  calls 1815
  average context per call 133140
  working minutes 532.2
  input_tokens 241649999
  cached_input_tokens 233844480
  output_tokens 992779
  reasoning_output_tokens 163854

seat C (harness claude, sessions 9a69cfdb-ea1e-4b82-8024-78de4341d326):
  models claude-fable-5-1
  effort high
  turns 54
  calls 526
  average context per call 138932
  working minutes 290.6
  first turn in window 2026-10-10T06:47:51.019Z 12.2 min
  input_tokens 14500
  output_tokens 834882
  cache_read_input_tokens 70334082
  cache_creation_input_tokens 2729412
  session 9a69cfdb-ea1e-4b82-8024-78de4341d326 totalCostUSD 124.46256994500015 (whole-session figure; can include other charts)

operator turns
  2026-10-10T06:46:45.714Z 15.8 min, output A=21659 B=19184 C=57481
  2026-10-10T07:37:31.740Z 0.3 min, output A=1799 B=0 C=0
  2026-10-10T07:40:29.019Z 12.4 min, output A=18808 B=17661 C=34717
  2026-10-10T07:53:27.589Z 1.0 min, output A=5523 B=0 C=0
  2026-10-10T07:54:28.044Z 3.3 min, output A=8827 B=0 C=0
  2026-10-10T07:59:41.116Z 3.8 min, output A=23592 B=0 C=0
  2026-10-10T08:03:56.337Z 0.2 min, output A=1005 B=0 C=0
  2026-10-10T08:04:41.292Z 11.8 min, output A=23223 B=282824 C=742684
  2026-10-15T09:28:36.976Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 C=0
  2026-10-15T09:28:41.038Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 C=0
  2026-10-15T09:29:42.846Z 12.1 min, output A=37889 B=12369 C=0
  2026-10-15T09:44:21.702Z 0.1 min, output A=1283 B=0 C=0
  2026-10-15T09:44:38.763Z 17.5 min, output A=33936 B=1771 C=0
  2026-10-15T10:04:01.620Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 C=0
  2026-10-15T10:14:24.056Z 0.5 min, output A=3392 B=0 C=0
  2026-10-15T11:48:57.969Z 18.0 min, output A=76505 B=3850 C=0
  2026-10-15T12:07:20.405Z 21.4 min, output A=37514 B=12723 C=0
  2026-10-15T12:28:50.269Z 1.1 min, output A=6354 B=879 C=0
  2026-10-15T12:32:10.330Z 0.3 min, output A=1252 B=0 C=0
  2026-10-15T12:42:01.450Z 0.3 min, output A=1657 B=0 C=0
  2026-10-15T15:21:20.110Z 4.2 min, output A=26680 B=0 C=0
  2026-10-15T15:25:36.732Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 C=0
  2026-10-15T15:28:46.836Z 0.7 min, output A=4336 B=0 C=0
  2026-10-15T15:29:31.081Z 0.2 min, output A=1381 B=0 C=0
  2026-10-15T15:32:10.366Z 5.9 min, output A=17592 B=3443 C=0
  2026-10-15T15:38:16.463Z 5.9 min, output A=13037 B=704 C=0
  2026-10-15T16:12:21.375Z 0.4 min, output A=2520 B=0 C=0
  2026-10-15T16:18:23.242Z 8.8 min, output A=26776 B=4889 C=0
  2026-10-15T16:30:40.577Z 0.2 min, output A=1272 B=0 C=0
  2026-10-15T16:31:33.131Z 14.6 min, output A=41821 B=5745 C=0
  2026-10-15T16:47:08.426Z 0.2 min, output A=1178 B=0 C=0
  2026-10-15T16:47:46.895Z 8.8 min, output A=29326 B=4601 C=0
  2026-10-15T16:58:04.912Z 0.1 min, output A=618 B=0 C=0
  2026-10-15T17:03:00.756Z 0.1 min, output A=985 B=0 C=0
  2026-10-15T17:04:03.171Z 0.7 min, output A=4455 B=0 C=0
  2026-10-15T17:05:13.884Z 14.8 min, output A=40463 B=8513 C=0
  2026-10-15T17:20:16.912Z 0.2 min, output A=1070 B=0 C=0
  2026-10-15T17:22:33.908Z 6.2 min, output A=18874 B=4597 C=0
  2026-10-15T17:29:41.923Z 0.1 min, output A=962 B=0 C=0
  2026-10-15T17:30:35.679Z 10.6 min, output A=44164 B=0 C=0
  2026-10-15T17:41:22.429Z 0.3 min, output A=1615 B=0 C=0
  2026-10-15T17:41:58.908Z 17.6 min, output A=83338 B=0 C=0
  2026-10-15T18:28:24.754Z 0.2 min, output A=932 B=0 C=0
  2026-10-15T18:32:06.221Z 3.5 min, output A=21085 B=0 C=0
  2026-10-15T19:23:22.100Z 0.1 min, output A=873 B=0 C=0
  2026-10-15T19:25:53.295Z 5.7 min, output A=30799 B=0 C=0
  2026-10-15T19:32:15.507Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 C=0
  2026-10-15T19:32:15.538Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 C=0
  2026-10-15T19:33:04.124Z 18.8 min, output A=78843 B=4197 C=0
  2026-10-15T19:54:14.209Z 0.2 min, output A=955 B=0 C=0
  2026-10-15T19:54:40.503Z 5.1 min, output A=19402 B=830 C=0
  2026-10-15T20:00:07.614Z 0.1 min, output A=373 B=0 C=0
  2026-10-15T20:03:21.426Z 0.1 min, output A=511 B=0 C=0
  2026-10-15T20:03:47.714Z 5.7 min, output A=15208 B=2599 C=0
  2026-10-15T20:28:38.254Z 0.1 min, output A=645 B=0 C=0
  2026-10-15T20:29:24.708Z 14.0 min, output A=37114 B=4941 C=0
  2026-10-15T20:47:09.544Z 0.2 min, output A=928 B=0 C=0
  2026-10-15T20:48:03.683Z 0.2 min, output A=860 B=0 C=0
  2026-10-15T20:49:12.756Z 1.0 min, output A=5909 B=0 C=0
  2026-10-15T20:53:51.319Z 0.1 min, output A=610 B=0 C=0
  2026-10-15T20:54:13.120Z 12.9 min, output A=54162 B=2421 C=0
  2026-10-15T21:07:28.995Z 0.6 min, output A=3271 B=0 C=0
  2026-10-15T21:08:15.980Z 1.8 min, output A=9556 B=0 C=0
  2026-10-15T21:10:04.523Z 7.7 min, output A=21401 B=5412 C=0
  2026-10-15T21:22:08.410Z 0.1 min, output A=699 B=0 C=0
  2026-10-15T21:23:16.065Z 10.2 min, output A=27900 B=4636 C=0
  2026-10-15T21:34:23.294Z 0.2 min, output A=937 B=0 C=0
  2026-10-15T21:38:06.436Z 8.2 min, output A=19600 B=3387 C=0
  2026-10-15T21:47:18.652Z 0.1 min, output A=865 B=0 C=0
  2026-10-15T21:49:21.259Z 5.0 min, output A=14566 B=1315 C=0
  2026-10-15T22:00:44.313Z 0.1 min, output A=621 B=0 C=0
  2026-10-15T22:01:11.007Z 9.3 min, output A=26924 B=5370 C=0
  2026-10-15T22:10:50.370Z 0.1 min, output A=774 B=0 C=0
  2026-10-15T22:13:38.840Z 19.0 min, output A=49735 B=4975 C=0
  2026-10-15T22:32:47.154Z 0.2 min, output A=897 B=0 C=0
  2026-10-15T22:33:42.998Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 C=0
  2026-10-15T22:34:33.397Z 5.3 min, output A=17341 B=0 C=0
  2026-10-15T22:40:32.908Z 14.1 min, output A=56383 B=3443 C=0
  2026-10-15T22:55:29.031Z 0.2 min, output A=998 B=0 C=0
  2026-10-15T22:59:55.179Z 0.1 min, output A=492 B=0 C=0
  2026-10-15T23:00:32.710Z 8.9 min, output A=31206 B=0 C=0
  2026-10-15T23:09:28.400Z 0.2 min, output A=461 B=0 C=0
  2026-10-15T23:09:38.414Z 20.1 min, output A=107162 B=0 C=0
  2026-10-16T05:43:05.572Z 0.2 min, output A=974 B=0 C=0
  2026-10-16T05:43:50.361Z 2.0 min, output A=12471 B=8032 C=0
  2026-10-16T05:53:52.213Z 22.8 min, output A=64472 B=6649 C=0
  2026-10-16T06:18:55.203Z 0.1 min, output A=615 B=0 C=0
  2026-10-16T06:20:38.473Z 0.7 min, output A=4298 B=0 C=0
  2026-10-16T06:24:13.958Z 0.1 min, output A=345 B=0 C=0
  2026-10-16T06:24:30.945Z 0.4 min, output A=2934 B=0 C=0
  2026-10-16T06:42:24.288Z 0.1 min, output A=330 B=0 C=0
  2026-10-16T06:43:21.900Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 C=0
  2026-10-16T06:43:46.247Z 4.1 min, output A=7676 B=1572 C=0
  2026-10-16T06:53:29.395Z 0.1 min, output A=170 B=0 C=0
  2026-10-16T06:53:54.116Z 0.3 min, output A=1823 B=0 C=0
  2026-10-16T07:06:29.574Z 1.2 min, output A=7362 B=0 C=0
  2026-10-16T07:13:12.579Z 3.7 min, output A=8998 B=0 C=0
  2026-10-16T07:16:53.759Z 0.1 min, output A=181 B=0 C=0
  2026-10-16T07:17:01.599Z 28.1 min, output A=71267 B=5077 C=0
  2026-10-16T07:45:09.828Z 20.9 min, output A=49791 B=6797 C=0
  2026-10-16T08:06:20.445Z 1.9 min, output A=2860 B=0 C=0
  2026-10-16T08:08:13.492Z 0.3 min, output A=1958 B=0 C=0
  2026-10-16T08:34:42.658Z 25.3 min, output A=63789 B=13944 C=0
  2026-10-16T09:00:44.810Z 0.2 min, output A=1235 B=0 C=0
  2026-10-16T09:01:22.544Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 C=0
  2026-10-16T09:01:59.193Z 0.7 min, output A=4838 B=0 C=0
  2026-10-16T09:05:07.425Z 10.6 min, output A=21833 B=7842 C=0
  2026-10-16T09:15:44.015Z 8.8 min, output A=26728 B=1375 C=0
  2026-10-16T09:27:38.927Z 0.2 min, output A=958 B=0 C=0
  2026-10-16T09:28:25.516Z 5.0 min, output A=31252 B=0 C=0
  2026-10-16T09:47:29.936Z 22.4 min, output A=47282 B=6309 C=0
  2026-10-16T10:10:06.921Z 0.2 min, output A=1364 B=0 C=0
  2026-10-16T10:11:17.614Z 17.7 min, output A=43498 B=6259 C=0
  2026-10-16T10:29:19.662Z 2.1 min, output A=13230 B=0 C=0
  2026-10-16T10:34:21.456Z 0.3 min, output A=1719 B=0 C=0
  2026-10-16T10:35:30.375Z 0.4 min, output A=2637 B=0 C=0
  2026-10-16T10:37:10.427Z 0.6 min, output A=3787 B=0 C=0
  2026-10-16T10:38:11.338Z 0.1 min, output A=471 B=0 C=0
  2026-10-16T10:38:43.672Z 5.3 min, output A=12804 B=1341 C=0
  2026-10-16T10:46:53.428Z 0.2 min, output A=1375 B=0 C=0
  2026-10-16T10:47:53.938Z 5.4 min, output A=25200 B=0 C=0
  2026-10-16T10:53:16.272Z 0.2 min, output A=1094 B=0 C=0
  2026-10-16T10:53:51.415Z 0.1 min, output A=670 B=0 C=0
  2026-10-16T10:54:43.729Z 32.5 min, output A=101600 B=17978 C=0
  2026-10-16T11:27:16.166Z 0.2 min, output A=1535 B=0 C=0
  2026-10-16T11:31:14.137Z 18.5 min, output A=57125 B=9326 C=0
  2026-10-16T11:51:37.075Z 0.2 min, output A=1007 B=0 C=0
  2026-10-16T11:52:31.072Z 15.0 min, output A=64211 B=0 C=0
  2026-10-16T12:35:05.055Z 0.2 min, output A=1247 B=0 C=0
  2026-10-16T12:35:39.925Z 33.4 min, output A=137637 B=8079 C=0
  2026-10-16T13:30:28.878Z 0.2 min, output A=831 B=0 C=0
  2026-10-16T13:31:59.439Z 26.7 min, output A=66494 B=9128 C=0
  2026-10-16T13:59:00.196Z 0.2 min, output A=1122 B=0 C=0
  2026-10-16T13:59:34.071Z 0.3 min, output A=1763 B=0 C=0
  2026-10-16T14:05:23.527Z 0.1 min, output A=543 B=0 C=0
  2026-10-16T14:06:18.453Z 10.9 min, output A=25263 B=5330 C=0
  2026-10-16T14:18:49.450Z 0.1 min, output A=479 B=0 C=0
  2026-10-16T14:28:36.647Z 8.3 min, output A=18004 B=5610 C=0
  2026-10-16T14:42:39.074Z 0.1 min, output A=413 B=0 C=0
  2026-10-16T15:14:15.518Z 0.1 min, output A=282 B=0 C=0
  2026-10-16T15:29:09.962Z 9.3 min, output A=16447 B=4985 C=0
  2026-10-16T15:38:52.837Z 2.2 min, output A=13739 B=0 C=0
  2026-10-16T15:41:21.754Z 7.7 min, output A=21478 B=0 C=0
  2026-10-16T15:50:34.204Z 38.9 min, output A=119675 B=17045 C=0
  2026-10-17T07:00:52.410Z 0.3 min, output A=1592 B=0 C=0
  2026-10-17T07:01:57.248Z 0.1 min, output A=450 B=0 C=0
  2026-10-17T07:02:48.818Z 1.1 min, output A=6570 B=0 C=0
  2026-10-17T07:22:43.635Z 37.2 min, output A=28025 B=9249 C=0
  2026-10-17T08:09:58.089Z 0.1 min, output A=508 B=0 C=0
  2026-10-17T08:12:26.301Z 0.6 min, output A=3824 B=0 C=0
  2026-10-17T08:21:41.733Z 0.4 min, output A=2711 B=0 C=0
  2026-10-17T08:26:45.147Z 14.7 min, output A=33892 B=0 C=0
  2026-10-17T08:52:35.940Z 0.2 min, output A=1011 B=0 C=0
  2026-10-17T08:59:33.410Z 1.7 min, output A=10037 B=0 C=0
  2026-10-17T09:01:50.145Z 3.1 min, output A=4353 B=1589 C=0
  2026-10-17T09:49:55.806Z 0.1 min, output A=355 B=0 C=0
  2026-10-17T09:50:32.820Z 0.1 min, output A=436 B=0 C=0
  2026-10-17T09:57:27.605Z 20.5 min, output A=89859 B=2373 C=0
  2026-10-17T14:59:34.418Z 0.3 min, output A=1681 B=0 C=0
  2026-10-17T15:21:03.134Z 0.2 min, output A=1028 B=0 C=0
  2026-10-17T15:21:31.271Z 16.7 min, output A=43038 B=4539 C=0
  2026-10-17T15:42:10.867Z 0.2 min, output A=1632 B=0 C=0
  2026-10-17T15:42:39.477Z 5.3 min, output A=30317 B=0 C=0
  2026-10-17T15:50:31.217Z 0.2 min, output A=1267 B=0 C=0
  2026-10-17T15:51:10.814Z 45.9 min, output A=103789 B=2379 C=0
  2026-10-17T16:45:01.403Z 0.2 min, output A=1457 B=0 C=0
  2026-10-17T16:46:14.792Z 1.1 min, output A=5778 B=0 C=0
  2026-10-17T16:49:36.837Z 0.2 min, output A=906 B=0 C=0
  2026-10-17T16:50:13.049Z 0.3 min, output A=1450 B=0 C=0
  2026-10-17T16:51:04.448Z 0.5 min, output A=2765 B=0 C=0
  2026-10-17T16:53:10.922Z 0.1 min, output A=793 B=0 C=0
  2026-10-17T16:54:01.471Z 0.1 min, output A=212 B=0 C=0
  2026-10-17T16:54:43.434Z 0.2 min, output A=794 B=0 C=0
  2026-10-17T16:54:53.739Z 0.5 min, output A=2966 B=0 C=0
  2026-10-17T16:56:49.216Z 0.0 min, output A=57 B=0 C=0
  2026-10-17T16:56:56.301Z incomplete (reply not finished before the next operator message or the window end), output A=0 B=0 C=0
  2026-10-17T16:57:05.366Z 0.5 min, output A=2633 B=0 C=0
  2026-10-17T16:57:58.415Z 0.2 min, output A=925 B=0 C=0
  2026-10-17T16:59:52.528Z 0.0 min, output A=67 B=0 C=0
  2026-10-17T17:00:05.353Z 0.3 min, output A=1530 B=0 C=0
  2026-10-17T17:01:04.979Z 40.0 min, output A=163839 B=36667 C=0
  2026-10-17T17:41:54.306Z 129.5 min, output A=471060 B=69247 C=0
  2026-10-17T19:51:24.790Z 0.7 min, output A=143 B=0 C=0
  2026-10-17T19:52:04.215Z 2.4 min, output A=7186 B=15359 C=0
  2026-10-17T19:56:03.097Z 13.1 min, output A=50737 B=19715 C=0
  2026-10-17T20:14:43.590Z 10.1 min, output A=25759 B=18341 C=0
  2026-10-17T20:26:04.789Z 25.3 min, output A=79509 B=28900 C=0
  2026-10-17T20:51:25.472Z 0.9 min, output A=4751 B=6780 C=0
  2026-10-17T20:54:06.206Z 20.5 min, output A=63324 B=31809 C=0
  2026-10-17T21:17:02.544Z 17.1 min, output A=54458 B=31580 C=0
  2026-10-17T21:39:29.317Z 6.7 min, output A=17694 B=25721 C=0
  2026-10-17T21:52:54.315Z 7.0 min, output A=16910 B=14408 C=0
  2026-10-17T22:03:16.449Z 10.1 min, output A=20116 B=24443 C=0
  2026-10-17T22:17:03.033Z 14.6 min, output A=33282 B=34133 C=0
  2026-10-17T22:38:00.697Z 13.0 min, output A=38050 B=28779 C=0
  2026-10-17T22:54:08.135Z 9.9 min, output A=20819 B=16811 C=0
  total operator wait 1271.7 min
