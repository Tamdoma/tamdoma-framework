# Flake

## Question
Q1 How does the playback probe stop returning unknown under load: bounded polls on the viewport state it already computes, capture diagnostics first and fix only the reproduced path, or move real-browser timing tests out of the merge gate?
Q2 Scope: this one probe, or every fixed sleep in a browser test that gates merge?
Q3 When autoplay is denied and the page reveals its fallback toggle, what must the hidden-toggle test expect?

### Carries
- slots/plan-merged.md F2, C3. plan-B.md F3 and D2, plan-C.md F2 and C2, plan-A.md C3.
- Off route (A,B,C): retries, quarantine without a cause.
- Failure record: issues/open/worktree-isolation/recording-consumers/review-B.md:173-199 (unknown on top, false on base).

## Findings
Notes: slots/flake-A.md, flake-B.md, flake-C.md, merged slots/flake-merged.md, rebuttals flake-rebuttal-B.md, flake-rebuttal-C.md.
- Candidate mechanism, not reproduced: under load the probe's scroll aborts a pending play(), the hidden-toggle fixture reveals its toggle on rejection (variant-01-hidden-toggle.html:345,355), the probe sees a reachable toggle with a paused video and leaves unknown (playback-probe.mjs:389,437-451). (B,C) Other unknown branches (:403 missing video, :449 persistence ran false) are not excluded, the failure record holds only the final value. (B rebuttal F3)
- Q1: bounded wait for playing or play rejection before the toggle check, a reason field next to the tri-state, the whole record as assertion message (A,C). Diagnose first (B). Moving the test out of the gate rejected (A,B,C).
- Q3 (B): the expected outcome when autoplay is denied and the page reveals its fallback toggle.
- Q2 count: 24 fixed sleeps in 7 files gate merge (C rebuttal R1, B adds verify-variant-parity.ts:143 fixture-supplied for 25). playback-probe.mjs has 12, 7 of them on the background path the fast-lane test runs (B rebuttal F1). motion-probe.mjs has 5.
- Scope: playback-probe.mjs only (A), playback first plus inventory (B), both shared libs (C).
- Raised outside the fork: move playback-probe.test.ts to core (C) goes to gate-speed. The core variant-review does not run the hidden-toggle fixture (grep 2026-10-11), so the test is not a duplicate. run-fixtures.ts:3044-3045 passes when no Chrome is found (C) goes to a new fork, silent-pass.

## Taken
Operator 2026-10-11: `1a | 2a | 3b |`
- Q1 1a: replace the pre-click fixed wait (playback-probe.mjs:97-102, :401) with one bounded wait for playing or play rejection. Every unknown carries a sibling reason field naming its branch, the tri-state stays. playback-probe.test.ts passes the whole record as the assertion message. Foreclosed: diagnose-first (B), moving the test out of the gate.
- Q2 2a: the hidden-toggle test keeps expecting false. A real autoplay failure fails the test with its reason. Foreclosed: accepting autoplay-denied as a pass.
- Q3 3b: both shared libs, playback-probe.mjs (12 sites) and motion-probe.mjs (5 sites), each fixed sleep that precedes a state read becomes a bounded wait on that state. Observation windows stay windows. The six Playwright and analytics waits stay until one goes red. Foreclosed: playback only, all 24.
- Binding pitfall removals: one total deadline per attempt at test scale, 100 ms polls, elapsed time recorded in the item. Planted hidden-toggle false and missing-video unknown stay as cases. review-variants.mjs:456-457 readers keep working.
