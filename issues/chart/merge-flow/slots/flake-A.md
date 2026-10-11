# Flake notes, slot A, 2026-10-11

## Q1
- Pick: wait for the condition, not the clock. In playback-probe.mjs, each fixed sleep that precedes a state read becomes a bounded poll on that same state (e.g. :160 poll until `away` is out of view, :164 poll until `back` is in view, each with a bound such as 3000 ms). unknown stays the answer only after the bound. Reason: the probe is product code (the design audit kit runs it against real sites), so its fixed sleeps also make real audit results depend on machine load. Fixing it fixes the product and the test at once. Cost: small edit, one deliberate-break test.
- Rejected: diagnostics first. Useful but the fixed sleep is visible in code, and a timing flake rarely reproduces on demand. Diagnostics can ride along (log which bound expired).
- Rejected: move the test out of the merge gate. The test proves a real product property (hidden controls refuse visitor pause). Out of the gate it stops protecting anything.
- Evidence: better-than-training · playback-probe.mjs:152-166, 13 setTimeout sites :100-244, 2026-10-11 · recording-consumers review-B.md:173-199 (unknown on top, false on base, same fixture).
- Pitfalls: a poll bound that is too long makes the genuinely-unscrollable case slow. Removed by keeping the bound near today's total sleep. A poll that collapses unknown into false would hide missing evidence (B). Removed by a test that a missing video still gives unknown.

## Q2
- Pick: every fixed sleep in this probe file that precedes a state read (13 sites, one file). Other browser tests: only those that gate merge and read state after a fixed sleep, listed by the peers' count. Reason: same class, same fix, but limit scope to proven gating sites so the leaf stays small.
- Rejected: a repo-wide sweep of all sleeps. Many sleeps are not followed by a state read and are harmless.
