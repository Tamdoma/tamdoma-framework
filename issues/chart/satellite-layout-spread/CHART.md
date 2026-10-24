# Chart: satellite-layout-spread

## Destination

Photo placements and per-site variant assignments spread across a satellite network, so the photo gate never halts on a valid upgrade and rendered review never fails a site for a placement mix it was told to use.

Route: lifecycle (debate no)

## Forks taken

- [assignment-prepass](forks/assignment-prepass.md): one source-side network pre-pass run by the photo gate and network-build; duplicate lone seeds on unbuilt sites re-spread; unbuilt and upgrade-listed sites migrate in memory before the occupancy scan; gate takes `--upgrade`; omission never erases placements (A's pick)
- [variant-pool](forks/variant-pool.md): both pair pools at least 16 pairs with visibly distinct modules in a new frozen minor version, blocked by satellite-viewport-fit (A's pick)
- [placement-mix](forks/placement-mix.md): reviewer stops failing equal placement-type sets; photo findings only for concrete per-entry defects; producer and reviewer state one rule (A's pick; C dissents)

## Open forks

None.

## Fog

None.

## Off route

- Already-built consumer networks holding duplicate protected pairs: framework cannot change their recorded layouts; they need a renderer_upgrade to the pooled version plus a review repair round (map R8).
- A gate hash-refresh mode that skips prepare (C's first view): withdrawn in rebuttal, the pre-pass migration covers #326.
- Subset builds capacity-check every uncovered config site (map M10): unchanged behavior, harmless once pools reach 16.

## Pending steps

None.

## Mode record

- mode 2026-10-21T10:34:45Z wA:pMT f0d9e228-d63f-49a2-a83b-c775903f196c: handover 2026-10-21T10:34:45Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/f0d9e228-d63f-49a2-a83b-c775903f196c/scratchpad/door-reset-2026-10-21T10:34:45Z.log: handed denied-dispatch-scan, satellite-layout-spread, satellite-name-checks, satellite-page-titles, satellite-identity-spread, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T10:35:24Z wA:pMT 461fb850-6876-4f2d-9b3c-56f9a070e003: continue autopilot (handover 2026-10-21T10:34:45Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-21 wA:pMT
- consultant: B wA:pMS (codex) and C wA:pTE (pi), restored by the operator; restart both on entry with peer-restart.ts
- consultant: fresh A (session 461fb850) restarted B and C at entry 2026-10-21T10:35Z, both `restarted`; both returned the opening map, rebuttal and leaf review (`done`, signal proven)
- recorded only: destination check 2026-10-21 `akrogon pull` ok at open (30 open issues) and before review (32); seeds #321, #326, #340 are this chart's own full match (A confirmed); #320 and #334 belong to satellite-page-fit; #343 is outside the handed list
- split (A's pick): issue `variant-spread` (#321, #326) with leaves `network-assignment-prepass` and `variant-pool` (blocked-by satellite-viewport-fit, which freezes from the same renderer source); standalone issue `placement-mix` (#340) with leaf `placement-mix-rule`; needs sheet: none; grants: none; proofs: none (no external operation)
- route: lifecycle, debate no for all three leaves (direct not offered under autopilot)
- pick against recommendation: none; C holds the shared-signature option on placement-mix
- leaf review: B and C corrections merged (migration only for unbuilt or upgrade-listed sites, planned in memory before any write; built-network exclusion narrowed; separation at 1440 on header_nav, hero, columns, footer with hierarchy structural; photo row only for per-entry defects); [slots/leaf-review-B.md](slots/leaf-review-B.md), [slots/leaf-review-C.md](slots/leaf-review-C.md)
- handed off: issues/open/variant-spread/network-assignment-prepass, issues/open/variant-spread/variant-pool, issues/open/placement-mix/placement-mix-rule (plan.synthesis), `akrogon status` valid; handed-off work waits for the operator's watcher
- usage: chart satellite-layout-spread - operator wait 18.3 min, operator turns 1; A=53812, C=32012, B=10234 output (at handoff); see [USAGE.md](USAGE.md)

Handed off 2026-10-21
