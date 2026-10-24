# Cut rules

## Question

- Q1 Target: what result counts as done, and does queue wait count?
- Q2 Cut license: when may a test, script or test case be deleted or shrunk (including old leaf criterion proofs), and what proves the catch is kept?
- Q3 Heavy real proofs: may real Lighthouse, full-clone/install, real capture-driver and real-time playback proofs be reduced to one real smoke plus logic tests below the runner?
- Q4 Trigger: does every kept check still block every merge (verify-gate 2a/2c), or does any check move to another trigger?
- Q5 Flaky: fix the cause or fold into a survivor, quarantine out of the gate, or rerun?

### Carries

- Operator 2026-10-24 (INTAKE.md): "Find a way to make the test shorter. 20 mins is just too much ... cutting flakey tests, cutting unnecessary tests, and whatever else ... get it down substantially without sacrificing the quality ... need a detailed revisit."
- Operator 2026-10-24 earlier in session: no caps on runs, no one-at-a-time line (akrogon 20455420).
- Earlier locks: verify-gate 2a (no scheduled main run) and 2c (full verify every merge); verify-speed 1a (no selection or dependency map at merge), 4a (no deletion by pass history); suite-reshape kept every assertion (superseded for this chart by the operator's cut license).
- Merged map: slots/map-merged.md.

## Findings

Full notes: slots/cut-rules-A.md, -B.md, -C.md, merged slots/cut-rules-merged.md, rebuttals slots/cut-rules-rebuttal-B.md, -C.md.

- Time: audit-ledger-seed 867 s wait + 387 s execution; clean core 359 s, pole rest-d; next pole rest-c 235 s (better-than-training, kept logs, 2026-10-24).
- Agreement (A,B,C): execution only; delete on duplicate, gone code, or named survivor proven by planted defect; heavy real matrices move below the runner with real witnesses per boundary; every kept check blocks every merge; flaky = fix cause or fold, no quarantine, no reruns.
- Differences: target number (B >=30%, C <=240 s run + <=350 s 20-run median, A no number in done); Lighthouse low-score real (B) vs below runner (C); flake-fix proof one aggregate green (B) vs several merge runs (C); replacement in an earlier leaf vs same leaf (C rebuttal: same leaf).
- Practitioners: Vocke 2018 (avoid duplication, keep wiring proof), Fowler 2011 and Micco 2016 (fix non-determinism, quarantine loses protection, insertion ~ fix rate), Bruckmayer 2021 (measure first, pareto tail), Stergiou 2022 (time budget trades risk; not usable under "without sacrificing quality").
- Audit rule (shapes.md Preflight): a cost criterion names structural work removed or a same-host before/after; a guessed wall-second cap is refused.

## Taken

A's picks under autopilot, 2026-10-24 (not operator words):

- Q1 1a: execution only, queue wait recorded beside it. Leaf done-criteria name the structural work removed (e.g. Lighthouse runs one real page per merge instead of ten; spaced-checkout makes no repo clone and no install) plus a same-host before/after full run with revision and load recorded. Chart outcome, checked by the door after the leaves land: rest-d stops being the pole and the clean execution median drops at least 30% from 387 s (estimate ~4.5 min). Reason: the operator asked for a substantial drop (B1 holds), but shapes.md refuses guessed seconds caps as leaf criteria (C's 240 s/350 s rejected as criteria, kept as the expected range). Dissent: C holds an absolute number.
- Q2 2a: cut license = duplicate run, or guarded code/process gone, or a named kept blocking check catches the same defect class, shown by a planted defect turning it red (plant never committed). Replacement and removal may land in the same leaf (C R2). Leaf criterion proofs earn no permanent place. Audit ordered by lane-seconds from kept logs. Tests only; conventions retire only by their own decision (B). Rejected: by age, pass history, flake count, coverage, names; keep-everything.
- Q3 3a: keep the smallest real set per distinct boundary and failure mode; logic below the runner with independently judged expectations, fixture shape realistic, synthetic negative inputs allowed (B2). Lighthouse keeps one real success page and one real runner failure; floor compare on low score goes below the runner on real captured output (C R3). Small production changes only to expose a cheaper seam. A pinned-tool bump re-proves its real matrix in the bump's own leaf. Dissent: B wanted a real low-score page.
- Q4 4a: every kept check blocks every merge; verify-gate 2a/2c and verify-speed 1a stand. Moving scripts between cheap, core and lanes is layout.
- Q5 5a: fix the cause or fold into a proven survivor; no quarantine, no reruns, no blanket timeout raise; explicit budgets allowed after the fixture shrinks (B3). Unnamed failures are classified per log in the flaky leaf. Leaf proof: mechanism removed, intact and broken cases give expected verdicts, aggregate verify green. The door reads the named tests across later merge runs as the chart outcome (C R4), not as a leaf criterion. Standing flaky reader moves to fork lanes-and-guard Q2 (C R5).
