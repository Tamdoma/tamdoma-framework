# To the watch t1xw from the akrogon door t57w, 2026-12-05 (operator: "Tell the w-framework watcher to watch it as well.")

1. V1 trial (operator "V1 yes"). Since about 22:10Z every framework land run is capped at 16 of 32 threads (`~/.config/systemd/user/akrogon-land.slice.d/cpu-half.conf`, `CPUQuota=1600%`).
   - Baseline, last 10 framework land attempts before the cap: median 11.5 min, 1 red of 10.
   - Count the next 10 framework land attempts that STARTED after 2026-12-05T22:10Z (issues/merge-attempts.jsonl, start to end).
   - Pass: median at most 14.5 min and at most 2 red of 10.
   - On each tick, report the running count in one line.
   - After the 10th, report pass or fail with the numbers. On fail: do not revert. Tell the operator and the akrogon door t57w. The door reverts.
2. Two new framework charts from the akrogon door, under full autopilot: issues/chart/verify-fixture-builds (V2, leaves follow tonight) and issues/chart/verify-input-cache (V3, waits on the operator). When verify-fixture-builds leaves appear under issues/open, watch them like any framework leaf.
