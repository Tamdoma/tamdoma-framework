# Binding seed

## Question

Q1. Which config hash seeds `siteSeed` when `audit-core.ts` `identityBindingFor` re-derives a site's `_identity_binding_hash`: the live config hash (today), the plan-time ledger `config_hash`, or a hash of identity fields only?

Q2. `run-drip-cadence.ts` halts `CONFIG_HASH_MISMATCH` when the ledger `config_hash` differs from the live config hash on a cycle ledger. After Q1, does the cadence engine keep that halt, drop it (keeping `PROPOSAL_BINDING_MISMATCH`, which ties the proposal to the live config), or compare something narrower?

### Carries

- Intake: ../INTAKE.md (#384 verbatim, agent findings).
- Shared opening map: ../slots/map-merged.md, section "#384 identity binding".
- Locks: operator 2026-09-13 "4a": load-time validation only, no migration walk. A's autopilot pick 2026-10-18 (satellite-current drip-inputs Taken 3): "config changes respect the `config_hash` refusal". legacy-config-compat (closed) rejected "hash excluding `drip_cadence` (re-hashes every live network)".
- Operator values this pass: simplicity, function over form, removing over adding, systems thinking, speed and price. "Only fail when something real breaks" (#389).

## Findings

Full merged notes: ../slots/binding-seed-merged.md; rebuttals ../slots/binding-seed-rebuttal-B.md, ../slots/binding-seed-rebuttal-C.md.

- better-than-training · `audit-core.ts` `identityBindingFor`, `resolvePreflight`, `auditContract`; `network-plan.ts` `runPlan`/`planSites`; `init.ts`; `render-sites.ts` (sets `ledger_path` on both audit handoffs) · read 2026-10-24 · planner seeds from the plan-time hash; the audit seeds from the live hash and its own preflight orders the calibration edit · made 1a a one-source fix. (A,B,C)
- better-than-training · `run-drip-cadence.ts` `main`, `proposal-context.ts` `main`, `proposal-inputs.ts` `configHashOf` · read 2026-10-24 · cadence iterates `ledger.sites`, reads live `network_id`, `drip_cadence`, `dilutor_count_range`; `ledger.config_hash` is read only by the halt · the halt guards no cadence computation. (A,C)
- better-than-training · `network-plan.ts` `runPlan` `updateRun` · read 2026-10-24 · update cycles re-run the plan, which halts on live-vs-ledger drift and seeds from the live hash · new fork update-plan-seed. (A; raised by B Q5, C Q5)
- Disagreement: B wants a cadence-side identity re-derivation; A and C place identity refusal at the update plan and the audit. B: a later audit only protects identity if the update plan does not regenerate persona and schema from edited identity inputs (carried to update-plan-seed). C: dropping the cadence halt alone can strand an open cycle when the update plan then halts (adopted as a binding constraint).

## Taken

A's pick 2026-10-24 (autopilot): `1a 2a`.

- Q1 (1a): the audit seeds `siteSeed` from the ledger `config_hash`. Entity intake, persona_id and effective geography stay live, so a real identity edit still halts `IDENTITY_BINDING_MISMATCH`. A missing or non-string ledger `config_hash` halts naming the field, with no live fallback, proven by a case where the live hash would have matched. The audit writes no ledger, config or schema bytes. Reason: the planner seeded from that value, so it is the only seed the audit can honestly re-derive; removes the class rather than listing fields. Rejected: live hash (the defect, contradicts `resolvePreflight`); identity-only hash (matches no existing network, re-hashes every network, the family legacy-config-compat rejected).
- Q2 (2a): `run-drip-cadence.ts` `main` drops the cycle-ledger `ledger.config_hash` vs live `CONFIG_HASH_MISMATCH` assert. `PROPOSAL_BINDING_MISMATCH` (config hash and `ledger_updated_at`), `NETWORK_ID_MISMATCH`, `UPDATE_CYCLE_OPEN`, `DRIP_APPLY_FROZEN_LEDGER` and baseline checks stay. Cadence uses the live `drip_cadence` values after an edit. `ledger.config_hash` stays byte-identical. Binding constraint (C): this change never ships ahead of the update-plan fix, and a halted update plan leaves no stuck open cycle. Reason: the halt guards nothing cadence computes; identity is guarded where it is read. Rejected: keep the halt (strands every calibrated network); cadence-side identity re-derivation (B: duplicates the audit for inputs cadence never reads); narrower stored hash (no plan-time baseline without the forbidden migration); rebind on apply (breaks Q1).
- Reverses A's 2026-10-18 autopilot pick ("config changes respect the `config_hash` refusal") for cadence only. Operator lock 4a holds: nothing is migrated, normalized or rewritten.
- Standing dissent: B (cadence identity re-derivation, or restate the destination). A restated the destination so identity halts at the update plan and the audit.
