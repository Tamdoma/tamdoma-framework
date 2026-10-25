# Design: verify-lanes-rebalance

## Binding decisions, verbatim

### Cut rules (issues/chart/verify-revisit/forks/cut-rules.md, Taken)

- Q1 1a: execution only, queue wait recorded beside it. Leaf done-criteria name the structural work removed (e.g. Lighthouse runs one real page per merge instead of ten; spaced-checkout makes no repo clone and no install) plus a same-host before/after full run with revision and load recorded. Chart outcome, checked by the door after the leaves land: rest-d stops being the pole and the clean execution median drops at least 30% from 387 s (estimate ~4.5 min). Reason: the operator asked for a substantial drop (B1 holds), but shapes.md refuses guessed seconds caps as leaf criteria (C's 240 s/350 s rejected as criteria, kept as the expected range). Dissent: C holds an absolute number.
- Q2 2a: cut license = duplicate run, or guarded code/process gone, or a named kept blocking check catches the same defect class, shown by a planted defect turning it red (plant never committed). Replacement and removal may land in the same leaf (C R2). Leaf criterion proofs earn no permanent place. Audit ordered by lane-seconds from kept logs. Tests only; conventions retire only by their own decision (B). Rejected: by age, pass history, flake count, coverage, names; keep-everything.
- Q3 3a: keep the smallest real set per distinct boundary and failure mode; logic below the runner with independently judged expectations, fixture shape realistic, synthetic negative inputs allowed (B2). Lighthouse keeps one real success page and one real runner failure; floor compare on low score goes below the runner on real captured output (C R3). Small production changes only to expose a cheaper seam. A pinned-tool bump re-proves its real matrix in the bump's own leaf. Dissent: B wanted a real low-score page.
- Q4 4a: every kept check blocks every merge; verify-gate 2a/2c and verify-speed 1a stand. Moving scripts between cheap, core and lanes is layout.
- Q5 5a: fix the cause or fold into a proven survivor; no quarantine, no reruns, no blanket timeout raise; explicit budgets allowed after the fixture shrinks (B3). Unnamed failures are classified per log in the flaky leaf. Leaf proof: mechanism removed, intact and broken cases give expected verdicts, aggregate verify green. The door reads the named tests across later merge runs as the chart outcome (C R4), not as a leaf criterion. Standing flaky reader moves to fork lanes-and-guard Q2 (C R5).

### Lanes and regrowth guard (issues/chart/verify-revisit/forks/lanes-and-guard.md, Taken)

- Q1 1a: one lanes leaf, last, blocked by every cost leaf. It rebalances the existing rest lists from per-script medians across the cost leaves' kept merge logs, and tries a two-shard hooks:selftest split from a fresh timings file with no more total workers than today (C R1: the keep-rule drops it if not green and shorter, so waiting for it to become the pole only costs a later leaf). A script becomes its own core member only when the measured layout needs it and its shared writes allow overlap (B). Each move keeps the suite-reshape keep-rule, cheap->core, isolation and emdash install->unit->e2e order. Total test counts match before and after (C). "Rest-d stops being the pole" means its work is balanced, not renamed (B). Per-script timeout oddities stay with the cut license, not this leaf. Rejected: new scheduler, one member per script, host cap.
- Q2 2a: verify-aliases fails when an executable check alias or a Bun test file is reached twice across cheap+core, using its existing traversal and expansion, with negative fixtures; it claims nothing about nested subprocess work and pins no lane names or counts (B3). A named merge-owner duty sits beside the existing cheaper-proof rule in `.claude/guides/testing.md`: at each merge the merge owner reads the completed run's slowest scripts and new `akrogon flaky` entries, and records any new cost or flip with its log in the existing merge report (B2). The door at chart open keeps showing `akrogon flaky` as intake. Rejected: C's kept cost table with a presence assert, because lighthouse-floor would have entered it with 168 s and passed, so presence does not stop the case that motivated it, while the table adds a hand-kept file that goes stale. Rejected: any seconds ceiling, scheduled reader. Dissent: C holds that prose duty already failed once and wants the table.
- Q3 3a: test:browser-owner stays in cheap. It fails fast on a broken reaper before core starts browsers across parallel members, and cheap is also the leaf gate; ~14 s per leaf check is not the operator's pain (cheap median 27 s over 803 runs). Dissent: B prefers trying the move under the keep-rule and says the suite does not certify later launches.
- Split: L1 lighthouse proof shrink; L2 spaced-checkout shrink; L3 fixture flakes (capture-failure-mode, phase-capture, shallow replay, stale-axis, unnamed classified per log); L4 variant-parity fold (diagnose exit 11 before replacing waits); L5 dedup and guard (duplicate invocations, Q2 assert, Q2 duty); L6 factory-update runs its fixtures without 51 spawns, same verdicts (C R4: runner mechanics, no check deleted, worst load inflater); L7 lanes, blocked by L1-L6. L1-L6 are independent. No fossil-audit leaf: after L7 the door reads the chart outcome and charts the next pole only if it is missed (B, C R5). Akrogon naming the failing script in flaky is a separate seed, offered to the operator later (C).

### Operator carries

- No caps: no host run cap, no per-script or per-run seconds ceiling (session 2026-10-24).
- Suite-reshape keep-rule: a layout move stays only if a full run is green and shorter.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: every test change is the proof of a criterion above or a deletion under the cut license with its survivor named and shown red on a planted defect; no hand-copied lists; a fixture captured from a real run names source, revision or date and capture command; no machinery is built (the existing bun test runner, fixtures and temp-directory setup are not machinery); a deliberate break turns each new proof red. No auth, secrets or outside calls are involved.

## Leaf architecture

Owned: package.json `framework:verify`, `framework:verify:core` and rest-list entries; `.claude/hooks/tests/verify-aliases.test.ts` lane pins (the exact-name namespace tests) changed to the semantic property they guard; the hooks:selftest script entry and any shard script; the verify-aliases assertion that hooks:selftest is a direct core member reached once (B F12).

Sharding uses `bun test --shard=<n>/2` with the existing `--timings` file, which bun lists as balancing shards by total time (`bun test --help`, checked 2026-10-24); no hand list exists. Open for the plan: confirm by a dry run where bun places files absent from the timings file (C). 41 of 301 hooks test files are absent from the committed timings (C); the plan regenerates it with `--update-timings` from a post-cut run before measuring.

A script becomes its own core member only when the measured layout needs it and its shared writes (ports, `.temp`, checksums, fixture installs) allow overlap. If two shards writing shared state need a suite repair, the split is dropped and the repair is reported to the door, never done here and never quietly re-serialized (B F13).

Per-script timeout oddities (for example a 600 s test timeout) stay with the cut license, not this leaf.

The chart outcome (rest-d not the pole, clean median down at least 30% from 387 s) is read by the door after this leaf, not a done-criterion here (cut-rules 1a).
