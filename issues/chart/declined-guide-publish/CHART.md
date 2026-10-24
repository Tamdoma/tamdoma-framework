# Chart: declined-guide-publish

## Destination

The declined-branch GTM import guide ends with a publish step that checks the container public ID, for every client.

Route: lifecycle (debate no)

## Forks taken

- [Guide publish step](forks/guide-publish-step.md): step 7 checks the public ID against `{analytics_public_id_value}`, stops on mismatch, then publishes; `Target container:` shows the public ID; proof is the template contract test, scope narrowed to the template (A's pick, B dissent on proof)

## Open forks

None.

## Fog

None.

## Off route

- `## GTM Installation` in `implementation-guide.md.j2` hardcodes `GTM-REAL1234` in both snippets instead of the site's public ID. A separate defect outside #296, recorded only under autopilot.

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
- mode 2026-10-19T22:21:47Z wA:pMT ebbd706c-4d2a-4b00-bfb4-887e981bfd71: handover 2026-10-19T22:21:47Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/citation-bot-check/slots/handover-2026-10-19T22:21:47Z.log: handed C5 fleet-watch-cron (waiting on grant approval), C7 custom-page-unit (waiting on grant approval), C3 citation-bot-check, C10 declined-guide-publish; consultants B (wA:pMS, codex)
- mode 2026-10-19T22:26:45Z wA:pMT ff8b2ec4-1a32-4aef-9c06-a0bcc56a07f7: handover 2026-10-19T22:26:45Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/declined-guide-publish/slots/handover-2026-10-19T22:26:45Z.log: handed C5 fleet-watch-cron (waiting on grant approval), C7 custom-page-unit (waiting on grant approval), C10 declined-guide-publish; consultants B (wA:pMS, codex)
- mode 2026-10-19T22:27:18Z wA:pMT 40998426-461f-4e0e-9e7f-618126f14e3c: continue autopilot (handover 2026-10-19T22:26:45Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-19 autopilot`
- consultant: B (wA:pMS, codex)
- consultant: B restarted on entry (session 01a15646-e81c-7b33-b485-4281c913ae09); fork notes, rebuttal and leaf review collected
- route: lifecycle, debate no (A's pick at the handoff review, very small issue)
- seed match: `issues/seeds/296-arch-create-analytics-config-declined.md` is #296 itself, full match confirmed by A
- handed off: `issues/open/declined-guide-publish/declined-guide-publish` (plan.synthesis, debate no, no grants, needs or proofs, B leaf review R5 and R6 applied, `akrogon status` valid)
- recorded only: hardcoded `GTM-REAL1234` in the guide's install snippets (Off route)
- usage: [USAGE.md](USAGE.md)

Handed off 2026-10-20
