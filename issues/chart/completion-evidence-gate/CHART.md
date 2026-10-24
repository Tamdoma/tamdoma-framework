# Chart: completion-evidence-gate

## Destination

A forked phase whose worker really finished can be closed by a supported path: a completed background launch counts as closed, and a worker never offered SubagentHandback is not held to a handback it could not make, while unfinished work is still refused.

Route: lifecycle (debate no)

## Forks taken

- [terminal-signals](forks/terminal-signals.md): completed host notice closes a legacy background Bash; host offer evidence in the transcript, not mode, decides the handback; two parallel leaves (A's autopilot pick)

## Open forks

None.

## Fog

None.

## Off route

- Refusal hint wording in `advance-phase.ts` `replayHint`: unchanged. After both leaves the printed recheck passes for both reported cases, and a legacy Agent launch already reports its own unresolved reason.
- Handback offer evidence in the pre-ledger replay (`legacyTerminalEvidence` still requires a handback): no report shows a broken pre-ledger no-offer record, and #305's records are ledger records.

## Pending steps

None.

## Mode record

- mode 2026-10-19T20:49:16Z wA:pMT 2148ae75-a27f-467c-8b88-15c5b0befefc: on, handed list C1 satellite-audit-blockers, C4 completion-evidence-gate, C2 satellite-config-evolution, C6 media-range-seek, C5 fleet-watch-cron, C9 blepsis-legacy-guard, C7 custom-page-unit, C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish; consultant B (wA:pMS, codex)
- mode 2026-10-19T21:08:27Z wA:pMT 2148ae75-a27f-467c-8b88-15c5b0befefc: handover 2026-10-19T21:08:27Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-evidence-gate/slots/handover-2026-10-19T21:08:27Z.log: handed C4 completion-evidence-gate, C2 satellite-config-evolution, C6 media-range-seek, C5 fleet-watch-cron, C9 blepsis-legacy-guard, C7 custom-page-unit, C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish; consultants B (wA:pMS, codex)
- mode 2026-10-19T21:08:57Z wA:pMT 80b72586-8b20-4ffc-8f9d-562aa8404fe1: continue autopilot (handover 2026-10-19T21:08:27Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-19 autopilot`
- consultant: B (wA:pMS, codex)
- route: lifecycle, debate no (A's pick at the handoff review)
- handed off: legacy-shell-notice, handback-offer-evidence (issues/open/completion-evidence-gate), `akrogon status` shows both at plan.synthesis
- usage: [USAGE.md](USAGE.md) `chart completion-evidence-gate - operator wait 15.5 min, operator turns 1; A=43568, B=18367 output`
- recorded only: flaky tests outside the handed list (`akrogon flaky` 2026-10-19): verify (unnamed) x3, verify (no test name) x3, verify recorded skill source replays in a fresh shallow checkout, cheap SIGTERM closeBrowser; no failed leaves in `akrogon status`
- consultant: B restarted at C4 entry, new session 01a155ff-3af2-7890-8c90-90a461277503
- friction: reading the #305 consumer transcripts was refused by the auto-mode classifier (PII); the chart proceeded on recorded probes

Handed off 2026-10-19
