# Chart: formspark-key-refresh

## Destination

Formspark provision never reports ready with a Botpoison public key that differs from the current BOTPOISON_PUBLIC_KEY.

Route: lifecycle (debate no)

## Forks taken

- [Key drift](forks/key-drift.md): provision saves the current BOTPOISON_PUBLIC_KEY on every requested recorded entry after the problem gate, states unchanged, no new problem or action; `ready` keeps meaning protection on (A's pick, autopilot)

## Open forks

None.

## Fog

None.

## Off route

- Certifying the public/secret pair through a real Botpoison submission: provision has no surface that sees the dashboard secret; taken as Q2 2a in [Key drift](forks/key-drift.md).

## Pending steps

None.

## Mode record

- mode 2026-10-19T20:49:16Z wA:pMT 2148ae75-a27f-467c-8b88-15c5b0befefc: on, handed list C1 satellite-audit-blockers, C4 completion-evidence-gate, C2 satellite-config-evolution, C6 media-range-seek, C5 fleet-watch-cron, C9 blepsis-legacy-guard, C7 custom-page-unit, C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish; consultant B (wA:pMS, codex)
- mode 2026-10-19T21:08:27Z wA:pMT 2148ae75-a27f-467c-8b88-15c5b0befefc: handover 2026-10-19T21:08:27Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-evidence-gate/slots/handover-2026-10-19T21:08:27Z.log: handed C4 completion-evidence-gate, C2 satellite-config-evolution, C6 media-range-seek, C5 fleet-watch-cron, C9 blepsis-legacy-guard, C7 custom-page-unit, C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish; consultants B (wA:pMS, codex)
- mode 2026-10-19T21:25:11Z wA:pMT 80b72586-8b20-4ffc-8f9d-562aa8404fe1: handover 2026-10-19T21:25:11Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-config-evolution/slots/handover-2026-10-19T21:25:11Z.log: handed C2 satellite-config-evolution, C6 media-range-seek, C5 fleet-watch-cron, C9 blepsis-legacy-guard, C7 custom-page-unit, C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish; consultants B (wA:pMS, codex)
- mode 2026-10-19T21:40:02Z wA:pMT da878638-27d1-460c-a2bd-c136cc0b2b7d: handover 2026-10-19T21:40:02Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/media-range-seek/slots/handover-2026-10-19T21:40:02Z.log: handed C6 media-range-seek, C5 fleet-watch-cron, C9 blepsis-legacy-guard, C7 custom-page-unit, C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish; consultants B (wA:pMS, codex)
- mode 2026-10-19T21:48:24Z wA:pMT f1733459-2c80-4ea5-ab1b-8d6744e84df7: handover 2026-10-19T21:48:24Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/fleet-watch-cron/slots/handover-2026-10-19T21:48:24Z.log: handed C5 fleet-watch-cron, C9 blepsis-legacy-guard, C7 custom-page-unit, C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish; consultants B (wA:pMS, codex)
- mode 2026-10-19T21:54:32Z wA:pMT edad96d4-0520-4b48-96b6-04c1144e0f7f: handover 2026-10-19T21:54:32Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-legacy-guard/slots/handover-2026-10-19T21:54:32Z.log: handed C5 fleet-watch-cron (waiting on grant approval), C9 blepsis-legacy-guard, C7 custom-page-unit, C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish; consultants B (wA:pMS, codex)
- mode 2026-10-19T22:02:02Z wA:pMT 76cd5578-0fdc-492c-b226-bc686b8ebc17: handover 2026-10-19T22:02:02Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/custom-page-unit/slots/handover-2026-10-19T22:02:02Z.log: handed C5 fleet-watch-cron (waiting on grant approval), C7 custom-page-unit, C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish; consultants B (wA:pMS, codex)
- mode 2026-10-19T22:13:08Z wA:pMT 1dc0c493-012d-4771-ad1f-31505b4c24a5: handover 2026-10-19T22:13:08Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/formspark-key-refresh/slots/handover-2026-10-19T22:13:08Z.log: handed C5 fleet-watch-cron (waiting on grant approval), C7 custom-page-unit (waiting on grant approval), C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish; consultants B (wA:pMS, codex)
- mode 2026-10-19T22:13:54Z wA:pMT ebbd706c-4d2a-4b00-bfb4-887e981bfd71: continue autopilot (handover 2026-10-19T22:13:08Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-19 autopilot`
- consultant: B (wA:pMS, codex)
- route: lifecycle (debate no; very small issue, A's handoff review answer under autopilot)
- handed off: framework issues/open/formspark-key-refresh/receipt-key-sync (plan.synthesis, sources Tamdoma/tamdoma-framework#312); grants none, inputs none, seats block none; B review corrections to criteria 3 and 4 applied (slots/leaf-review-B.md)
- recorded only: destination seed 269 (EmDash forms) mentions Formspark but is unrelated; flaky verify/cheap tests from `akrogon flaky` are outside the handed list
- friction: A's fresh read-only GET probe of a Formspark form was refused by the session permission classifier (credential materialization); the decision rested on the 2026-10-10 recorded proofs instead
- usage: [USAGE.md](USAGE.md)

Handed off 2026-10-20
