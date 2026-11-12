# Slot B disagreement-only rebuttal

RB1. Q2 attributes "C4 is the only source of `(unnamed)`" to B.
I did not make that claim. The two currently displayed entries are C4,
but recovered logs contain other unnamed hooks: meta-content coverage,
phase-capture, satellite-live-replay, slot-render, review-phase-placement
and favicon-e2e. Keep the distinction between current display and causes.
My reason for retaining C4 was a concrete recurring lifetime problem
missed by its guard, not exclusive ownership of unnamed failures.
Evidence: scope-B Q2/O4; map-B appendix V12-V13, V19-V21, V25, V27,
V30-V31, V59/V64. Logs dated Oct 21-Nov 3, recovered/read Nov 11.
Tier: better-than-training, log bytes and source.

RB2. Q2 says P1 shows "a proxied request never arrives as GET /".
P1 establishes that behavior for the tested Node fetch calls only.
It does not exclude a different HTTP client or request construction
inside the build. Replace the universal statement with the measured one.
The sender remains unknown, so P1 cannot by itself justify filtering
GET / or declaring those requests unrelated to the build.
Evidence: scope-merged New evidence P1, Nov 11, explicitly limited to
Node fetch; map-B F7, recorder stores method/URL without sender identity.
Tier: better-than-training, bounded local measurement and source.

RB3. Q5's "Each leaf proves its witness in isolation" is not my proof rule
if it means serial behavior or only standalone green tests.
C2 needs controlled overlapping browser lifetimes to expose cross-owner
closure. Private test resources prevent unrelated interference, while
the witness deliberately exercises the relevant concurrency.
Retain owning-suite evidence in its real composition and required
aggregate verify. Standalone witness green alone is insufficient.
Evidence: scope-B Q5/O9, map-B D6 and A2; scope Carries proof standard.
Source inspected Nov 11; standing verify-revisit Q5 decision Oct 24.
Tiers: operator for the proof requirement, better-than-training for
the global browser lifecycle in assertSiteFonts.
