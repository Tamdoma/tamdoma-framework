# Chart: business-write-orchestrator

## Destination

A business record a later blueprint phase requires can be added after operator approval, without bypassing the business-write hook or re-approving earlier phases.

Route: lifecycle (debate no)

## Forks taken

- [lane-home](forks/lane-home.md): one named collection skill writes missing business records through the existing declared-output lane in any phase, and ecommerce info-gathering collects team; korvat gets it by `/admin-factory-update` (A's pick)
- [lane-shape](forks/lane-shape.md): `admin-add-business-records` may declare any exact business file outside `from-client/`, create-only; approval is procedural (facts with sources in the handoff), no approval field (A's pick)
- [ecommerce-team](forks/ecommerce-team.md): ecommerce Phase 0 tree and Phase 1 required information ask for `team/overview.md`, exit criteria unchanged, text only (A's pick, corrected after leaf review)

## Open forks

None.

## Fog

None.

## Off route

- Window caller binding: `matchDeclaredBusinessOutput` matches any live window without caller identity (B). It is shared by every declared-output lane and nested workers legitimately write under a dispatch, so binding is a cross-lane change, not #333 (C). Pre-existing risk.
- Agent Bash writes into the business root do not reach `decideBusinessWrite` (`pretool/pretool-bash-lease.ts` guards only `select-mockup.ts`). General Bash hardening is not #333; the lane and its proof use Write only (C).
- `PURCHASE_FACT_MISSING` (record present, fact absent): editing an existing record is outside #333's "added" and outside create-only (C).
- Non-resetting return to info-gathering: rejected on cost in [lane-home](forks/lane-home.md).

## Pending steps

None.

## Mode record

- mode 2026-10-21T07:19:46Z wA:pMT c93356a7-44d3-49fb-a661-9369b6fa1c82: on; handed #313-#341 split into 18 charts (list in issues/chart/resumed-agent-completion/CHART.md); consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T07:26:35Z wA:pMT c614408d-2240-4197-8321-bd6d46311514: changed list: consultants restored by operator ("bring them back / it's a must", "And consult with them across all charts."); B wA:pMS (codex), C wA:pTE (pi) for every remaining handed chart
- mode 2026-10-21T09:07:57Z wA:pMT a6c34eee-1c3a-4aa3-884c-1ff2c7c048a3: handover 2026-10-21T09:07:57Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/a6c34eee-1c3a-4aa3-884c-1ff2c7c048a3/scratchpad/door-reset-2026-10-21T09:07:57Z.log: handed denied-dispatch-scan, business-write-orchestrator, rewrite-candidate, update-lockfile, dilutor-liveness, satellite-page-fit, satellite-layout-spread, satellite-name-checks, satellite-page-titles, satellite-identity-spread, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T09:08:47Z wA:pMT 12053168-b028-45ed-a672-837b6b1d88f5: continue autopilot (handover 2026-10-21T09:07:57Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-21 wA:pMT
- consultant: B wA:pMS (codex) and C wA:pTE (pi), restored by the operator; restart both on entry with peer-restart.ts
- consultant: fresh A (session 12053168) restarted B and C at entry 2026-10-21T09:08Z, both `restarted`; both returned the opening map, rebuttal, leaf review and final-shape check (`done`, signal proven)
- recorded only: destination check 2026-10-21 `akrogon pull` ok (32 open issues); seed #333 is this chart's own full match (A confirmed); #338 belongs to handed chart rewrite-candidate; #342 and #343 are new seeds outside the handed list
- split (A's pick): one issue `late-business-records` with two parallel leaves, `business-record-lane` (forks lane-home, lane-shape) and `ecommerce-team-intake` (forks lane-home Q1, ecommerce-team), both sourcing Tamdoma/tamdoma-framework#333, no `blocked-by`; needs sheet: none; grants: none; proofs: none (no external operations)
- route: lifecycle, debate no (A's pick at the handoff review); no `slots:` block
- pick against recommendation: none; held dissent: B on record-family admission and verified consent (lane-shape), B R1 rerun-consumption criterion (held in business-record-lane design)
- handed off: issues/open/late-business-records/business-record-lane, issues/open/late-business-records/ecommerce-team-intake (`akrogon status`: both plan.synthesis)
- usage: [USAGE.md](USAGE.md)

Handed off 2026-10-21
