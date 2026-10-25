# Chart: check-speedups

## Destination

framework: `bun run framework:verify:cheap` runs every member once with the same failures reported and finishes in at most 80% of its before time on the same host, and `bun run test:playback-probe` finishes in at most 80% of its before time with the pause-persistence proof still failing when the toggle does nothing.

Route: lifecycle

## Forks taken

- [speedup-shape](forks/speedup-shape.md): 1a whole-command median ratio ≤ 0.80, 2a one parallel cheap list, 3a diagnose-first playback fix, 4a two parallel leaves (A's autopilot picks)

## Open forks

## Fog

## Off route

- I3 networkidle floor in `unchanged-output.ts`: removable wait time not instrumented, and the replacement wait could miss late-starting requests (map-rebuttal-B.md F4). Investigation only, not charted.
- I4 in-suite `--parallel` plus re-deal: ~3 to 8% of the merge-verify wall (map-rebuttal-B.md F5, map-rebuttal-C.md point 4).
- I5 stage collapse, merge bounces, same-tree reuse, flaky list, token cost: rejected with evidence in INTAKE.md Agent findings.

## Pending steps

none

## Mode record

- mode 2026-10-25T19:17:00Z wA:pMT d02003fd-b4ec-4fa6-aca1-ec4911f73988: on, handed I1 and I2 (INTAKE.md "selection and mode"); consultants B wA:pMS, C wA:pTE
- mode 2026-10-25T19:37:07Z wA:pMT d02003fd-b4ec-4fa6-aca1-ec4911f73988: off, every handed chart handed off

## Autopilot

- switch-on: INTAKE.md "Source: operator 2026-10-25 selection and mode"
- consultant: B wA:pMS codex; C wA:pTE pi (C's first map came from a different model, kept as evidence `slots/map-C.md`; C2 run is C's vote)
- route: lifecycle
- recorded only: `akrogon flaky` lists 20 entries, topped by handoff-schema-subroutine-contracts (2026-10-24); outside the handed list
- consultant review: leaf drafts reviewed by B (`slots/leaves-B.md`, 5 points) and C (`slots/leaves-C.md`, 6 points); all taken into the drafts with slot tags; B L3 recorded as a correction in `forks/speedup-shape.md` Taken
- handed off: check-speedups/cheap-parallel, check-speedups/playback-pause-wait (plan.synthesis, `akrogon status` 2026-10-25)
- usage: chart check-speedups - operator wait 72.5 min, operator turns 8; A=79717, B=32782, C=unmeasured output (outcome partial, `USAGE.md`)

Handed off 2026-10-25
