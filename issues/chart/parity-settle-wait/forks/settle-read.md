# Settle the scenario reads

## Question

Q1 What ends a scenario's start and end read in verify-variant-parity.ts: a bounded poll of the declared state, a longer fixed wait, animation completion, or a retry?
Q2 Do the record's actions, including `wait`, still run as written?
Q3 What budget bounds the start and end polls?
Q4 Which fixed sleeps in the script are in scope: scenario path only, or layout and visibility too?
Q5 Does the motion-record writer contract change?
Q6 What proves the fix without depending on machine load, and which new cases are written?

### Carries

- Signposts (forks/signposts.md Taken): 2a smallest change that removes the reported failure, 5a remove the failure class at its source, 6a no waiver flags, 3a/correction: tests approved.
- merge-flow/forks/flake.md Taken (operator, 2026-10-11): a fixed sleep before a state read becomes a bounded wait on that state, one total deadline, 100 ms polls, elapsed recorded; retries and quarantine without a cause off route. Scoped to playback-probe.mjs and motion-probe.mjs; this script was not in scope.

## Findings

Notes: slots/map-A.md, slots/map-B.md (blind maps, used as this fork's notes), merged slots/settle-read-merged.md, rebuttal slots/settle-read-rebuttal-B.md.

- Surface (better-than-training, 2026-11-09): runScenario reads start once, replays actions (record `wait` = fixed waitForTimeout), reads end once; runParity sleeps 200 ms after each scenario navigation; sectionBoxes and the reduced-motion/js-off contexts read once after 200 ms. post-build-gate.md Gate 3 runs the same CLI on real builds and blocks on non-zero, so the flake also reaches client builds. contracts.md `_motion-record.json Schema` says nothing about when start or end is read; its example scenario has no wait.
- Practitioner (B, read 2026-11-09): Playwright actionability treats opacity 0 as visible and a click does not wait for a fade (https://playwright.dev/docs/actionability); page.waitForFunction default timeout can be 0 (https://playwright.dev/docs/api/class-page#page-wait-for-function); CSS Transitions start on style change events whose timing CSS does not fix (https://www.w3.org/TR/css-transitions-1/#starting); computed-style reads are not a rendering barrier for scroll timelines (https://www.w3.org/TR/scroll-animations-1/#event-loop).
- Measurement: #579 not reproduced. A: 10 runs at host load average 42 on 32 cores, 12 runs at CDP CPU throttle 6x/20x, 0 native failures. B: 9 runs at throttle 1/6/20x, 0 native failures. B P3: an injected stale first endpoint read is red on current code and green with a 100 ms / 5 s poll. B P4: fail-end-state stays red with polling. Cause stays suspected (late frames), the read strategy is proven.
- Proof records: B P1 `hc run --bg --name parity-map-b-baseline bun run test:variant-parity` at e99e54e3eccde5f9ffeb885af74c6461e689d2b0, Playwright 1.63.0, Chromium 153.0.8010.12, 2026-11-09: exit 0, all fixture, launch-budget, import and CLI checks passed; scratch removed at exit; limits: base head only. B P3/P4 commands and limits in slots/map-B.md `Probes run and their limits`; temporary files removed. A's measurement scripts lived in the session scratchpad and are discarded.
- Final-shape check (slots/settle-read-final-check-B.md): F1 Q4 wording and F2 Q6 accepted-risk wording adopted 2026-11-09 as restatements; no mechanism change, no further check.
- Leaf review (slots/leaf-review-B.md) 2026-11-09: LR1 one synchronous `evaluate` per snapshot made binding in the design (restates Q1); LR2 actions keep their own timeouts, every poll reads at least once and judges expiry after the read (restates Q3 without interrupting actions); LR3 proof commands recorded. Adopted as restatements, no mechanism change beyond Q1/Q3.
- Agreement (A,B): Q1 poll, all observed properties in one snapshot, host-side loop; Q2 actions unchanged; Q3 one scenario deadline 5,000 ms plus declared waits; Q4 scenario path only.
- Q5: B accepts the sentence if it documents checker behavior only and keeps ordered actions and wait durations (rebuttal).
- Q6 standing dissent (B): a timed fixture is not a guaranteed red on old code because a host delay past the reveal time lets the single read pass; B wants a gated stale-first-read case at the injected-browser boundary plus controlled cases for multi-property conjunction, the shared deadline and ordered wait replay.

## Taken

A's pick under full autopilot (not operator words), 2026-11-09:

- Q1: after the record's actions, poll all observed properties together in one snapshot every 100 ms until every one is within tolerance (existing `within`), or the deadline passes; on expiry the check fails with property, expected, last observed value and elapsed ms. Same for the start read before the actions. Browser errors propagate. Rejected: longer fixed waits (move the threshold, production gate keeps the flake), animation `finished` (misses a transition not yet started, scroll timelines never finish), retries (off route by the 2026-10-11 lock). Signpost: 5a.
- Q2: every record action runs as written and in order, `wait` included; polling begins after replay. Rejected: reinterpreting or dropping waits (changes record meaning).
- Q3: one monotonic deadline per scenario of 5,000 ms plus the sum of the scenario's declared `wait` ms, covering start poll, actions and end poll. The post-load 200 ms sleep before scenarios is removed, since the start poll replaces it. Rejected: per-phase or per-property budgets (multiply failure time), record-supplied deadlines.
- Q4: scenario path only. sectionBoxes and visibility-context sleeps stay; no observed failure, and layout measurement and content visibility need different readiness rules from an expected-value poll (B final check F1). Off route with that reason. Signpost: 2a.
- Q5: one sentence in design-create-components/kit/contracts.md `_motion-record.json Schema` stating that the checker reads start after load and end after the actions, each as the value the target reaches within the checker's deadline, with actions and wait durations replayed as written. Writer behavior and schema unchanged. Reason: standing design, writer and checker share one rule.
- Q6: a new pass fixture whose native end state is set 1,500 ms after the scroll, past its record's 300 ms wait; it fails on the base head (shown in the report) and passes after. Existing negatives keep their identities: fail-end-state, fail-fallback-never-runs, fail-double-init (wrong start), fail-unresolvable-target. No conjunction, deadline or replay-order cases: actions replay is unchanged code, and a multiplied deadline only costs time. Accepted false-pass risk: an implementation that matched properties separately could pass a scenario whose required property vector never exists, and the same checker blocks real builds in post-build-gate.md Gate 3; the single-snapshot rule in Q1 is the guard, with no dedicated case (B final check F2). Rejected: a gated test seam at the browser boundary (couples the test to the number of reads, new test machinery). Cost: a revert to single reads passes the fixture only if the host stalls the read past 1.2 s, so the regression signal is near-certain, not guaranteed. Standing consultant dissent: B (Q6, see Findings).
- Proof limit: eventual match of the declared state within the deadline, not a final settled animation; an animation crossing the end value and settling elsewhere can pass, the same exposure as today's single read.
