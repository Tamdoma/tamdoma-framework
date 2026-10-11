# Flake merged notes, 2026-10-11

## Q1 Stop unknown under load
- Mechanism: the hidden-toggle fixture reveals its toggle when `play()` rejects (variant-01-hidden-toggle.html:345,355). The probe scrolls before inspecting the toggle (:97-102, :140). Under load play is still pending, a pause aborts it, the toggle appears, the probe sees `reachable` with a paused video, and `paused_persists` stays `unknown` (:389,:437-451). (B as a possibility, C as a concrete race, not reproduced)
- The two sleeps at :160 and :164 run only after a click on a playing toggle, so they are not the failing path. (C, corrects A and plan-C C2)
- O1 Replace the pre-click wait (:97-102 and :401) with one bounded wait for playing (`!v.paused && v.currentTime > 0`) or a play rejection. Add a reason field next to the tri-state, and pass the whole record as the test's assertion message. (C, A's direction) Cost: one lib, one test line.
- O2 Capture diagnostics first, fix only the reproduced path. (B) C answers that the record already carries `play_rejected_name` and `autoplayed_on_screen`, and the test message hides them.
- O3 Move real-browser tests out of the gate. Rejected (A,B,C): it is the only proof of the visitor-pause property.
- Q3 raised by B: what must the test expect when play is denied and the page reveals its fallback toggle on purpose? Settle it before changing the assertion. (B)

## Q2 Scope
- Count: 22 fixed sleeps in 6 files gate merge (C), or 25 in 7 files when migrate-to-baseline.js:891 and motion-probe.mjs:325 are counted (B). 12 are in playback-probe.mjs, the only ones in the fast lane. (B,C)
- O4 playback-probe.mjs only. (A)
- O5 playback path first, inventory the rest, no other changes in this leaf. (B)
- O6 both shared libs, playback-probe.mjs and motion-probe.mjs (16 sleeps), leave the six Playwright waits until one goes red. (C)
- Rejected (A,B,C): mechanical replacement of every sleep. Analytics windows and observation windows are not readiness sleeps. (B)

## Pitfalls
- A bound that is too short is the same flake. Bound at test scale, poll every 100 ms, record elapsed time. (C) One total deadline, not a fresh timeout per sample. (B)
- Changing `unknown` to strings breaks review-variants.mjs:456-457. Keep the tri-state and add a sibling reason field. (C)
- Polling until the expected answer appears hides a broken control. Keep the planted hidden-toggle false case and the missing-evidence unknown case. (A,B,C)

## Raised, outside this fork
- Move playback-probe.test.ts from hooks:selftest to core, next to test:variant-review, which may already run the same fixture. That takes the only browser launch out of the fast lane. (C)
- test-audit-satellite-network/test/run-fixtures.ts:3044-3045 passes when no Chrome is found. A sensor that cannot go red. (C)
