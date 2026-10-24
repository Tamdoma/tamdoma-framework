# Chart: blepsis-legacy-guard

## Destination

A caller with its own BLEPSIS_RUNTIME_DIR is never blocked by a legacy browser-core folder it does not use.

Route: lifecycle (debate no)

## Forks taken

- [override-guard](forks/override-guard.md): 1a (A, autopilot): legacy scan only for the default runtime dir; `.migrating` first for every dir

## Open forks

None.

## Fog

None.

## Off route

- Framework `spine.test.ts` per-run isolation (it uses a fixed short `bc-sp` path): separate scope; no framework change is needed once blepsis is fixed (A,B).
- Changes to `scripts/migrate.mjs`: unchanged by the pick.
- The client-acceptance workerd failure named in #299: excluded by the report itself.

## Pending steps

None.

## Mode record

- mode 2026-10-19T20:49:16Z wA:pMT 2148ae75-a27f-467c-8b88-15c5b0befefc: on, handed list C1 satellite-audit-blockers, C4 completion-evidence-gate, C2 satellite-config-evolution, C6 media-range-seek, C5 fleet-watch-cron, C9 blepsis-legacy-guard, C7 custom-page-unit, C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish; consultant B (wA:pMS, codex)
- mode 2026-10-19T21:08:27Z wA:pMT 2148ae75-a27f-467c-8b88-15c5b0befefc: handover 2026-10-19T21:08:27Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-evidence-gate/slots/handover-2026-10-19T21:08:27Z.log: handed C4 completion-evidence-gate, C2 satellite-config-evolution, C6 media-range-seek, C5 fleet-watch-cron, C9 blepsis-legacy-guard, C7 custom-page-unit, C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish; consultants B (wA:pMS, codex)
- mode 2026-10-19T21:25:11Z wA:pMT 80b72586-8b20-4ffc-8f9d-562aa8404fe1: handover 2026-10-19T21:25:11Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-config-evolution/slots/handover-2026-10-19T21:25:11Z.log: handed C2 satellite-config-evolution, C6 media-range-seek, C5 fleet-watch-cron, C9 blepsis-legacy-guard, C7 custom-page-unit, C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish; consultants B (wA:pMS, codex)
- mode 2026-10-19T21:40:02Z wA:pMT da878638-27d1-460c-a2bd-c136cc0b2b7d: handover 2026-10-19T21:40:02Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/media-range-seek/slots/handover-2026-10-19T21:40:02Z.log: handed C6 media-range-seek, C5 fleet-watch-cron, C9 blepsis-legacy-guard, C7 custom-page-unit, C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish; consultants B (wA:pMS, codex)
- mode 2026-10-19T21:48:24Z wA:pMT f1733459-2c80-4ea5-ab1b-8d6744e84df7: handover 2026-10-19T21:48:24Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/fleet-watch-cron/slots/handover-2026-10-19T21:48:24Z.log: handed C5 fleet-watch-cron, C9 blepsis-legacy-guard, C7 custom-page-unit, C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish; consultants B (wA:pMS, codex)
- mode 2026-10-19T21:54:32Z wA:pMT edad96d4-0520-4b48-96b6-04c1144e0f7f: handover 2026-10-19T21:54:32Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-legacy-guard/slots/handover-2026-10-19T21:54:32Z.log: handed C5 fleet-watch-cron (waiting on grant approval), C9 blepsis-legacy-guard, C7 custom-page-unit, C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish; consultants B (wA:pMS, codex)
- mode 2026-10-19T21:54:50Z wA:pMT 76cd5578-0fdc-492c-b226-bc686b8ebc17: continue autopilot (handover 2026-10-19T21:54:32Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-19 autopilot`
- consultant: B (wA:pMS, codex)
- consultant restart: B restarted 2026-10-19T21:55Z on chart entry (session 01a15629-3584-7012-8c1a-1ca06fab0683)
- route: lifecycle (debate no, very small issue)
- handed off: blepsis `issues/open/custom-runtime-guard/custom-runtime-guard` (plan.synthesis, sources Tamdoma/tamdoma-framework#299), `akrogon status` valid; dispatch waits for the operator's watcher
- recorded only: #299 is this chart's own full match; blepsis has no seeds
- usage: [USAGE.md](USAGE.md)
- pick against recommendation: none; override-guard 1a narrows the operator's 2026-10-04 "4b override bypass" foreclosure to custom destinations (A's pick, reason in the fork)

Handed off 2026-10-20
