# Chart: update-lockfile

## Destination

A framework update that changes the consumer's root `package.json` leaves a `bun.lock` consistent with it, so the consumer's lockfile CI step passes after the update commit.

Route: lifecycle (debate no)

## Forks taken

- [lock-shape](forks/lock-shape.md): every update that plans a lock finishes it with the staged bun run over the merged manifest and today's seed (A's pick)
- [registry-env](forks/registry-env.md): staging keeps inheriting env and on-disk project config, as today (A's pick, C dissents)

## Open forks

None.

## Fog

None.

## Off route

- Repairing a consumer whose lock is already stale on a same-release rerun: the no-op exit stays ahead of lock work, and the known consumer applied the manual fix (commit 40a625287). (A,B,C)
- Pinning or installing a bun version in the updater: bun 1.4.2 accepted 1.4.3-built locks unchanged (lock-shape proof P3). (A,B,C)
- Shielding the staged lock build from host registry settings: see [registry-env](forks/registry-env.md); the silent tarball-URL rewrite on a host with a registry override predates this chart.

## Pending steps

None.

## Mode record

- mode 2026-10-21T07:19:46Z wA:pMT c93356a7-44d3-49fb-a661-9369b6fa1c82: on; handed #313-#341 split into 18 charts (list in issues/chart/resumed-agent-completion/CHART.md); consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T07:26:35Z wA:pMT c614408d-2240-4197-8321-bd6d46311514: changed list: consultants restored by operator ("bring them back / it's a must", "And consult with them across all charts."); B wA:pMS (codex), C wA:pTE (pi) for every remaining handed chart
- mode 2026-10-21T09:43:50Z wA:pMT a4a31375-7599-465f-8f65-1987ab33d13d: handover 2026-10-21T09:43:50Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/a4a31375-7599-465f-8f65-1987ab33d13d/scratchpad/door-reset-2026-10-21T09:43:50Z.log: handed denied-dispatch-scan, update-lockfile, dilutor-liveness, satellite-page-fit, satellite-layout-spread, satellite-name-checks, satellite-page-titles, satellite-identity-spread, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T09:44:25Z wA:pMT 7eb1f955-13a9-4da7-b201-c31feb962413: continue autopilot (handover 2026-10-21T09:43:50Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-21 wA:pMT
- consultant: B wA:pMS (codex) and C wA:pTE (pi), restored by the operator; restart both on entry with peer-restart.ts
- consultant: fresh A (session 7eb1f955) restarted B and C at entry 2026-10-21T09:44Z, both `restarted`; both returned the opening map, map rebuttal, registry-env notes and rebuttal (`done`, signal proven)
- recorded only: `akrogon pull` ok at open (31 open issues); seed 316 is this chart's own full match (A confirmed); no other seed matches the scope; flaky tests listed by `akrogon flaky` are outside the handed list
- pick against recommendation: none; registry-env pick O1 keeps C's standing dissent (chart widens a silent URL-rewrite path on hosts with a registry override; C would shield staging)
- recorded only: the silent tarball-URL rewrite under a host registry override (registry-env Findings) is a candidate report for a later chart, not filed
- route: lifecycle, debate no (very small issue)
- handed off: lock-staged-always (issues/open/update-lockfile/lock-staged-always, plan.synthesis, sources Tamdoma/tamdoma-framework#316), `akrogon status` valid; leaf drafts reviewed by B and C, all seven corrections applied with slot tags
- usage: see [USAGE.md](USAGE.md)

Handed off 2026-10-21
