# Design: probe-waits

## Binding decisions, verbatim
From issues/chart/merge-flow/forks/flake.md, Taken, operator 2026-10-11 `1a | 2a | 3b |`:
- Q1 1a: replace the pre-click fixed wait (playback-probe.mjs:97-102, :401) with one bounded wait for playing or play rejection. Every unknown carries a sibling reason field naming its branch, the tri-state stays. playback-probe.test.ts passes the whole record as the assertion message. Foreclosed: diagnose-first (B), moving the test out of the gate.
- Q2 2a: the hidden-toggle test keeps expecting false. A real autoplay failure fails the test with its reason. Foreclosed: accepting autoplay-denied as a pass.
- Q3 3b: both shared libs, playback-probe.mjs (12 sites) and motion-probe.mjs (5 sites), each fixed sleep that precedes a state read becomes a bounded wait on that state. Observation windows stay windows. The six Playwright and analytics waits stay until one goes red. Foreclosed: playback only, all 24.
- Binding pitfall removals: one total deadline per attempt at test scale, 100 ms polls, elapsed time recorded in the item. Planted hidden-toggle false and missing-video unknown stay as cases. review-variants.mjs:456-457 readers keep working.
Chart Off route: retries and quarantine are excluded.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- The browser behavior is the thing under test, so the existing real-Chromium playback test is the cheapest sufficient proof. No new runner.
- Criterion 1 proof: 20 runs of the playback proof while another core lane runs beside it, recorded in the implementation report with the load source named. Not a new committed test.
- Line note (C): :97-102 is the 1200 ms scroll settle inside SCROLLED_SNAP_EXPR and :401 the settle before the initial snapshot (:402). Both precede the toggle inspection, which is where the race lives (flake-C mechanism). The 900 ms sleep after the click (:500) is covered by Q3 as a sleep before a state read.
- Site counts (C): today's pattern counts differ from the 12 and 5 in the Taken. The report lists every replaced and every kept sleep by line, instead of matching a count.
- Observation windows (pause persistence, network absence) are not readiness sleeps and stay windows (flake-B R2).

## Leaf architecture
- Owned: playback-probe.mjs, motion-probe.mjs, .claude/hooks/tests/playback-probe.test.ts (assertion message, a missing-video case, reason-field assertions, an autoplay-rejected case), fixtures under .claude/hooks/tests/fixtures/mockup-video/ for planted cases. (B,C)
- Item shape adds `<field>_reason: string` beside each tri-state field and `wait_ms: number`. Existing field names and values stay.
- Bounded wait: one total deadline per probe attempt, 100 ms polls, the last observed state kept on expiry.
- Excluded: verify-variant-parity.ts, verify-offer-tracking.ts, actions.spec.ts, motion-probe.spec.ts waits, the test's lane (playback-to-core).
