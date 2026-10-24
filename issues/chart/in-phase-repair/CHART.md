# Chart: framework

## Destination

A defect an agent finds in its own work during a phase or subphase goes back to the producing agent, is repaired and rechecked within a bound, and reaches the operator only when the cause is something the agent cannot supply.

Route: lifecycle (debate no)

## Forks taken

- [Repair rule](forks/repair-rule.md): one repair rule lives in the shared HALT Protocol. The Dispatch Contract points to it, and a `halt.md` orchestrator step applies it to every HALT. The agent may repair when the defect is agent-owned, its authoritative inputs are retained, no new fact or decision is needed, and the operation is safe. The bound is 2 rounds per check per artifact, and a repeated finding ends the rounds. A recheck is the same check plus every invalidated freshness check. Exhaustion is `HALT: INCOMPLETE` with each round's findings. Local text that routes to the operator or bars the rerun is removed in four places. No paid run. One leaf.

## Open forks

none

## Fog

none

## Off route

- Gate-phase sites. The intake scope excludes gates and phase checks:
  - test-verify H9 (`content-writing-coverage.md`), H17 (`finished-site-review.md`, `render-coverage.md`, `text-contrast-measurement.md`), H21 (`content-extraction-coverage.md`)
  - composition slot audit H20 (`composition-slot-audit.md`)
  - landing census H8 census arm (`landing-census.ts`)
  - satellite rendered review F1, F11, F12, F13 (`verify-rendered-review.ts`, `audit-core.ts`)
  - the `parallel.md` Repair Lane non-batch disposition
  - C dissents on H20 (forks/repair-rule.md Q5).
- Re-entry into a closed phase, which is lifecycle work: F8 `PLAN_FIT_MISSING`, F9 `BODY_H1_PRESENT`, F10 body-binding rebind, F17 sitemap alias after deploy, F19 URL smoke after deploy. The shared rule HALTs these naming the producer.
- Low-confidence holes with no forcing local text: C F5 and U1-U7, B U1-U11. The shared rule and the `halt.md` step classify them at runtime.

## Pending steps

none

## Mode record

- mode 2026-10-22T09:23:20Z wA:pMT 9f0a484c-b916-4622-a1a1-a39029024753: on handed in-phase-repair (every hole from the stop audit); consultants B wA:pMS, C wA:pTE
- mode 2026-10-22T09:50:24Z wA:pMT 9f0a484c-b916-4622-a1a1-a39029024753: off, every handed chart handed off

## Autopilot

- switch-on: INTAKE.md, Source: operator 2026-10-22 autopilot switch-on
- consultant: B wA:pMS codex, C wA:pTE pi
- route: lifecycle, debate no
- recorded only: gate-phase repair holes (H9, H17, H20, H21, F1, F11-F13) are candidates for a separate chart if the operator wants gate routing changed
- handed off: in-phase-repair/repair-before-halt (plan.synthesis, debate no)
- recorded only: seed #362 overlaps in part and was not imported
- usage: chart in-phase-repair - operator wait 26.9 min, operator turns 1; A=80999, B=14384, C=39994 output

Handed off 2026-10-22
