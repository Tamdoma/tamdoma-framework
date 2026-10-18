# Chart: emdash-live-adoption

## Destination
An already-live static site gains EmDash without downtime: a separate candidate Worker is built and accepted, then cut over to the custom domain, with the old Worker kept for a bounded rollback.

Route: lifecycle. Three leaves in `issues/open/emdash-live-adoption/`:
- preflight-transition (#232 consequence 5): runtime and review mode change at prep, not preflight. Transfers now.
- adoption-candidate: dedicated adoption blueprint, isolated candidate, quiesced old builds. Held, blocked by emdash-launch fresh-bringup, launch-recovery, d1-location.
- adoption-cutover: final-origin build, ownership move, rollback, retirement. Held, blocked by adoption-candidate, proofs P1-P4.

## Forks taken
- [Adoption path](forks/adoption-path.md): separate candidate, dedicated adoption blueprint, narrow lock amendments, preflight-transition local (A's pick in autopilot).

## Open forks
None.

## Fog
None. Cutover and rollback provider behavior are proofs P2 and P3 of the held adoption-cutover leaf.

## Off route
None.

## Pending steps
- G5 deferred by the operator 2026-10-18 ("G5 later"). adoption-candidate and adoption-cutover stay held. Operator 2026-10-18T06:10Z, verbatim: "Q1 one, Q2 yes, Q3 1a, G1 yes, G2 yes, G3 yes, G4 yes, G5 later, G6 yes, G7a yes, G7b later. Just make sure to delete the throwayas carefully when youre done. I want to keep my cloudlfare account fully clean."

## Mode record
- mode 2026-10-17T17:04:09Z wA:pMT 773ba851-3d2f-4491-861b-1432f9e5c45a: on, handed list seeds #269 to #295, #297 and #298 plus the 17 open charts, consultant B (wA:pMS, codex), C not used

## Autopilot
- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-17 autopilot`
- consultant: B (wA:pMS, codex), sessions 01a13578-96c9-7ec3-b4f7-6adfe5193e3c (systems map) and 01a14ad0-9af1-7b03-828a-abef37155db7 (rebuttal). C (wA:pTE) is not a consultant in this mode.
- route: lifecycle, debate set at the handoff review

## Handoff
- Transferred 2026-10-18 at origin/main 77cde526f to `issues/open/emdash-live-adoption/` (EPIC.md): preflight-transition (no GitHub source, #232 stays with the held leaves). B leaf review F1 applied, final check "agree" ([leaf-final-B](slots/leaf-final-B.md)). Gaps empty, no collisions.
- Held, not drafted:
  - adoption-candidate: blocked by emdash-launch fresh-bringup, launch-recovery and d1-location, proof P1.
  - adoption-cutover: blocked by adoption-candidate, proofs P2-P4 on a disposable zone and two Workers under an operator grant.
- Usage: chart-usage.ts failed on seats.yaml seat C with a null session, usage unmeasured.
