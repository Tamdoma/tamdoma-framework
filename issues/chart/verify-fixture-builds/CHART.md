# Chart: verify-fixture-builds

## Destination

When the emdash lanes run, setup that two or more tests read unchanged is done once per run instead of once per test, if a measurement after emdash-trim-area shows a saving worth the change, proven by paired lane runs with the same test names and outcomes and less CPU. Otherwise nothing changes and the measurement is recorded. Map: slots/map-merged.md.

Route: lifecycle

## Forks taken

- [signposts](forks/signposts.md): A's picks 1a 2a 3a 4a 5a (session original)
- [shared-setup](forks/shared-setup.md): one leaf, measure first, share only proven duplicates, test helpers only
- [plan](slots/plan-final-shape.md): plan checked by B, C, D (plan-check-*, plan-final-check-*); A adopts `## After the final check`

## Open forks

## Fog

## Off route

## Pending steps

- V1 trial evaluation (machine setting, outside the repo). Owner: the akrogon door t57w. Prerequisite: land 9f130608 ends (the watch sends "9f130608 ended"); then write its `throttled_usec` to direct/v1-throttle-snapshot.txt. Check: after 10 framework land attempts started after 22:10Z, run `python3 -I direct/v1-trial.py <framework>/issues` and apply the verdicts in slots/plan-final-shape.md `## After the final check` item 2. Revert is `rm ~/.config/systemd/user/akrogon-land.slice.d/cpu-half.conf && systemctl --user daemon-reload`.
  - Started 2026-12-06T01:55:20Z after land 9f130608 ended merged at 01:54:24Z. Throttle snapshot 3829920262 usec (direct/v1-throttle-snapshot.txt), most of it during 9f130608's run under the cap. 9f130608 started before the cap and is in neither window (direct/v1-trial.py base filter). Baseline re-read unchanged: 72 attempts, 18 red, merged median 11.1 min, stall share 0.134.
  - Verdict 2026-12-06T07:36Z: harm fail, cap reverted (`cpu.max` reads `max 100000`). After 8 of 10 attempts: 2 reds, both site-build-trim-area (5be98a6e, 9c2f283b), with failing names in `timeouts`; the fail line is 2 or more, so the remaining 2 cannot change it. Also: merged median 13.7 min (limit 14.1), stall share 0.249 against 0.134 baseline, throttled 41,603 s since the snapshot. Reader fix the same day: the output was cut at 20,000 characters, which broke JSON parsing; the cut is removed.

- emdash-shared-setup: retired 2026-12-06 before any code (plan.synthesis, no branch or commits) by the operator decision in lean-tests forks/scoped-verify.md Taken Q1/Q3: no recurring framework test builds a site, boots a server or drives a browser, so no emdash setup is left to share. Asked by t4vv, B, C, D agreed. Leaf files kept at retired/.

## Mode record

- mode 2026-12-05T22:12:00Z t57w /home/ivan/.claude/projects/-home-ivan-Work-infra-akrogon/4dace0c5-aa4d-487d-918e-f0f17e4c4469.jsonl: on full autopilot; handed verify-fixture-builds, verify-input-cache; consultants B t5fn (claude claude-fable-5-2 high), C t5fp (agy neon xhigh), D t5fq (pi openai/gpt-6.2-astra high), door-created

## Autopilot

- switch-on: INTAKE.md "Source: operator 2026-12-05 (akrogon door t57w), decisions"
- consultant: B t5fn claude claude-fable-5-2 high; C t5fp agy neon xhigh; D t5fq pi openai/gpt-6.2-astra high
- consultant: restarted 2026-12-05 for these charts as B t5gh, C t5gj, D t5gk (same recipes); seats.yaml holds the entries
- signposts: A — original in issues/chart/verify-fixture-builds/forks/signposts.md
- route: lifecycle
- main step: V1 machine setting (outside the repo) ~/.config/systemd/user/akrogon-land.slice.d/cpu-half.conf CPUQuota=1600%, verified by akrogon-land.slice cpu.max "1600000 100000"

## Left open

- none

Handed off 2026-12-05
