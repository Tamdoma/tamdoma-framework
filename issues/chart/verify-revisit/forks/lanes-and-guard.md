# Lanes and regrowth guard

## Question

- Q1 Lanes: after cuts, how is core laid out (rebalance rest lists from kept-log medians, shard hooks:selftest, separate lanes for browser-heavy scripts)?
- Q2 Regrowth: what stops a new slow script (like lighthouse-floor, +168 s four days after suite-reshape) or new flaky tests from undoing the gain, and who reads `akrogon flaky` after this chart?
- Q3 Cheap: does test:browser-owner (13.8 s of 28 s) stay in cheap?

### Carries

- Taken answers of forks/cut-rules.md.
- Operator: no caps (session 2026-10-24); suite-reshape keep-rule (a move stays only if a full run is green and shorter).

## Findings

Blind notes slots/lanes-and-guard-A.md, -B.md, -C.md; merge slots/lanes-and-guard-merged.md; rebuttals slots/lanes-and-guard-rebuttal-B.md, -C.md (2026-10-24).

- `hooks:selftest` writes `--timings=.claude/hooks/selftest-timings.json` on every run (package.json:8), so a post-cut run gives fresh file times (C R1). The committed copy dates from 2026-10-16.
- test:factory-update (51 sequential spawns, 74.6 s clean, 546.8 s loaded) sits in rest-a (package.json:178).
- verify-aliases asserts once-ness only for named scripts; backlink-promotion-map runs in cheap and rest-b (B, C).

## Taken

A's picks under autopilot, 2026-10-24 (not operator words):

- Q1 1a: one lanes leaf, last, blocked by every cost leaf. It rebalances the existing rest lists from per-script medians across the cost leaves' kept merge logs, and tries a two-shard hooks:selftest split from a fresh timings file with no more total workers than today (C R1: the keep-rule drops it if not green and shorter, so waiting for it to become the pole only costs a later leaf). A script becomes its own core member only when the measured layout needs it and its shared writes allow overlap (B). Each move keeps the suite-reshape keep-rule, cheap->core, isolation and emdash install->unit->e2e order. Total test counts match before and after (C). "Rest-d stops being the pole" means its work is balanced, not renamed (B). Per-script timeout oddities stay with the cut license, not this leaf. Rejected: new scheduler, one member per script, host cap.
- Q2 2a: verify-aliases fails when an executable check alias or a Bun test file is reached twice across cheap+core, using its existing traversal and expansion, with negative fixtures; it claims nothing about nested subprocess work and pins no lane names or counts (B3). A named merge-owner duty sits beside the existing cheaper-proof rule in `.claude/guides/testing.md`: at each merge the merge owner reads the completed run's slowest scripts and new `akrogon flaky` entries, and records any new cost or flip with its log in the existing merge report (B2). The door at chart open keeps showing `akrogon flaky` as intake. Rejected: C's kept cost table with a presence assert, because lighthouse-floor would have entered it with 168 s and passed, so presence does not stop the case that motivated it, while the table adds a hand-kept file that goes stale. Rejected: any seconds ceiling, scheduled reader. Dissent: C holds that prose duty already failed once and wants the table.
- Q3 3a: test:browser-owner stays in cheap. It fails fast on a broken reaper before core starts browsers across parallel members, and cheap is also the leaf gate; ~14 s per leaf check is not the operator's pain (cheap median 27 s over 803 runs). Dissent: B prefers trying the move under the keep-rule and says the suite does not certify later launches.
- Split: L1 lighthouse proof shrink; L2 spaced-checkout shrink; L3 fixture flakes (capture-failure-mode, phase-capture, shallow replay, stale-axis, unnamed classified per log); L4 variant-parity fold (diagnose exit 11 before replacing waits); L5 dedup and guard (duplicate invocations, Q2 assert, Q2 duty); L6 factory-update runs its fixtures without 51 spawns, same verdicts (C R4: runner mechanics, no check deleted, worst load inflater); L7 lanes, blocked by L1-L6. L1-L6 are independent. No fossil-audit leaf: after L7 the door reads the chart outcome and charts the next pole only if it is missed (B, C R5). Akrogon naming the failing script in flaky is a separate seed, offered to the operator later (C).
