# Chart: satellite-binding-seed

## Destination

A satellite network whose config is edited after planning in fields that are not identity inputs (calibration thresholds, Lighthouse sample size, drip policy) passes the audit's identity binding and runs the drip cadence engine, while an edit to a real identity input (target city, region, persona, entity intake) still halts at the update plan and the audit, and a served-domain edit halts at the update plan. Source #384.

Route: lifecycle (debate no)

## Forks taken

- [binding-seed](forks/binding-seed.md): audit seeds from the ledger `config_hash` with live identity inputs; cadence drops its ledger-vs-live halt, never ahead of the update-plan fix (A's pick)
- [update-plan-seed](forks/update-plan-seed.md): init, update plan and research previews seed from the ledger and halt on drift only before any update cycle; the update plan refuses identity and served-domain edits before any mutation (A's pick)

## Open forks

none

## Fog

none

## Off route

- A supported rebind route for `init.ts` and the initial `network-plan.ts` run: they write the first artifacts from the live config, so their `CONFIG_HASH_MISMATCH` halt before any build protects a real break. (A,B,C) The update-cycle runs are fork update-plan-seed.
- Resolving the remaining calibration markers in memory: no evidence-backed default exists (update-plan-seed Q3). (A,B,C)

## Pending steps

none

## Mode record

- mode 2026-10-24T10:18:39Z wA:pMT 417fa4a5-0911-4d0d-86eb-6894b207e7e1: on handed #381 #382 #383 #384 #385 #386; consultants B wA:pMS, C wA:pTE; INTAKE.md "Source: operator 2026-10-24 autopilot switch-on"

## Autopilot

- switch-on: INTAKE.md "Source: operator 2026-10-24 autopilot switch-on"
- consultant: B wA:pMS codex, C wA:pTE pi, restarted 2026-10-24T10:19Z before the shared opening map
- route: lifecycle (direct not offered under autopilot)
- pick against recommendation: split (opening map): #384 alone first, #381+#382+#383 one chart, #385+#386 one chart. A's pick; C dissents on both groupings (slots/map-rebuttal-C.md). Reason: one destination each, leaves stay parallel inside a chart, fewer charts cost fewer handovers and restarts. #384 first because it is the smallest and blocks network-build of an in-flight network (B,C).
- recorded only: flaky tests listed by `akrogon flaky` 2026-10-24 (10 entries, none in the handed list); open charts checkout-event-owner (Held), emdash-live-adoption, forms-wiring, fleet-watch-cron (no marker) outside the handed list.
- handoff review (A's pick): two parallel leaves under issue satellite-binding-seed, audit-ledger-seed and update-cycle-seed, no blocked-by (B,C: no actual dependency; cadence and the update-plan fix share one leaf per the binding constraint). debate no (default, deterministic code). seats: no block (no model-sensitive work). Grants none, needs none, proofs none (no external operation). No live-run criterion. #384 full seed match confirmed by A.
- leaf review: B and C corrections adopted in update-cycle-seed (criterion 4 states, first-mutation wording, previews take the seed only, persona class, canonical-hostname domain compare). update-plan-seed Taken Q2 refined to match.
- handed off: audit-ledger-seed, update-cycle-seed (issues/open/satellite-binding-seed), 2026-10-24
- usage: chart satellite-binding-seed - operator wait 45.4 min, operator turns 1; A=80497, C=53993, B=21250 output (outcome done)
- friction: `akrogon pull` needs PATH prefixed with the gh 2.103.0 install (`gh` resolves to the removed 2.102.1).

Handed off 2026-10-24
