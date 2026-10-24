# Chart: review-prep-contract

## Destination

Satellite audit review-prep and post-audit validate only their own mode's inputs, refuse a missing config path with MISSING_INPUTS, write their log, and hand deliverable verification literal output paths it accepts (#359, #363).

Route: lifecycle (debate no)

## Forks taken

- [parked-digest-recovery](forks/parked-digest-recovery.md): no new recovery route (A's autopilot pick)
- [inventory-source](forks/inventory-source.md): `prepare-rendered-review.ts` writes the review-prep log with literal inventory, and the contract says entries are literal (A's autopilot pick)
- [audit-steps](forks/audit-steps.md): delete the duplicate preflight and post-audit entry points, and `readConfig` refuses a missing config path with MISSING_INPUTS (A's autopilot pick)
- [split](forks/split.md): two standalone issues, one leaf each (A's autopilot pick)

## Open forks

none

## Fog

none

## Off route

- #359: no proof that residue acceptance clears every parked-digest deadlock. With the producer fixed, the authorized rerun passes, so no recovery route is built. (B rebuttal B6, fork parked-digest-recovery)

## Pending steps

none

## Mode record

- mode 2026-10-22T18:28:08Z wA:pMT 9f0a484c-b916-4622-a1a1-a39029024753: on handed #357-#377 as charts hook-evidence-integrity, review-prep-contract, satellite-version-pins, satellite-frozen-content-repair, satellite-renderer-1-10-3, website-speed; consultants B wA:pMS
- mode 2026-10-22T18:53:34Z wA:pMT 9f0a484c-b916-4622-a1a1-a39029024753: handover 2026-10-22T18:53:34Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/9f0a484c-b916-4622-a1a1-a39029024753/scratchpad/door-reset.log: handed review-prep-contract, satellite-version-pins, satellite-frozen-content-repair, satellite-renderer-1-10-3, website-speed; consultants B wA:pMS
- mode 2026-10-22T18:53:57Z wA:pMT b3309e61-e52c-401c-8bd9-f4399217f76e: continue autopilot (handover 2026-10-22T18:53:34Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) section "Source: operator 2026-10-22 door message"
- consultant: B wA:pMS (codex), active; shared opening map and rebuttal in issues/chart/hook-evidence-integrity/slots/; restarted before this chart's first exchange (state restarted); leaf review in slots/leaf-review-B.md; standing dissent B1 (migrate the four replay-harness callers instead of an optional handoff argument), recorded in the review-prep-log design
- route: lifecycle (debate no)
- handed off: review-prep-log (#359), audit-route-steps (#363), each a standalone issue at plan.synthesis, validated by akrogon status
- recorded only: seeds #359 and #363 are this chart's own sources (A confirms the full match). No other seed matches this chart.
- friction: the shared opening map already gave both blind positions per fork, so fork rounds cite it and B's one exchange in this chart was the leaf review
- usage: see [USAGE.md](USAGE.md)

Handed off 2026-10-22
