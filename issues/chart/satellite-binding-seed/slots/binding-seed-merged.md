# binding-seed merged notes (A, B, C)

Sources: binding-seed-B.md, binding-seed-C.md, A's own research (below). Tags name agreeing seats.

## Q1 audit seed

- Pick: seed `siteSeed` from the ledger `config_hash` (plan-time), identity inputs stay live (entity_intake, persona_id, effective geography). (A,B,C)
- Rejected: live hash, which is the defect and contradicts the audit's own `resolvePreflight` order to calibrate (A,B,C). Identity-only hash, which cannot reproduce any existing seed and re-hashes every network (A,B,C).
- Boundary: `render-sites.ts` already sets `ledger_path` on both audit handoffs; `auditContract` already halts `MISSING_INPUTS` without it (A, inspected). A missing or non-string `config_hash` halts naming the field, with no live fallback, proven by a case where the live hash would match (B,C). Do not copy `validateLedgerDeliverables`' silent return. (C)
- Done-criteria: calibration-only edit passes schema and JSON-LD binding for every site (A,B,C); city, region override, entity_intake or persona_id change still halts (A,B,C); unedited network unchanged (C); audit writes no ledger, config or schema bytes (B,C). Fail-first against today's code, since `run-fixtures.ts` derives expectations from a live hash. (B,C)
- Pitfall: anything that rewrites ledger `config_hash` to the live value breaks the audit seed afterwards. (B,C)

## Q2 cadence halt

- Drop the `isCycleLedger` ledger-vs-live `CONFIG_HASH_MISMATCH` assert in `run-drip-cadence.ts` `main`; keep `PROPOSAL_BINDING_MISMATCH` (both legs), `NETWORK_ID_MISMATCH`, open-cycle, frozen-ledger and baseline checks. (A,C)
- B: drop the full-hash assert but re-derive site identity in cadence through a shared binding check before any write, because a fresh proposal can bind to a config with a changed city. B notes deletion-only is enough if identity refusal may wait for a later audit.
- A: identity refusal belongs to the audit. Cadence reads sites from `ledger.sites`, not `config.sites` (C), and nothing in cadence consumes `ledger.config_hash` except the assert (C). An update cycle re-plans and rebuilds, and the build's audit keeps the live identity check (Q1). A second identity check in cadence duplicates it.
- Rejected: keep the halt (A,B,C); narrower stored hash (no plan-time baseline exists, would need the forbidden migration) (A,B,C); rebind the ledger on apply (breaks Q1) (C).
- Done-criteria: cycle runs after a calibration-only edit and after a `drip_cadence` edit, using the edited cadence values (C); stale proposal still halts (B,C); `ledger.config_hash` byte-identical after the run (C); frozen 0.3.0 behaviour unchanged (B,C).
- This reverses A's 2026-10-18 autopilot pick for cadence only, recorded as such. Operator lock 4a holds: nothing is migrated or rewritten. (A,B,C)

## New question raised (B Q5, C Q5, A confirmed)

- `network-plan.ts` `runPlan` runs during update cycles (`updateRun` when `ledger.update_cycles` is non-empty) and halts `CONFIG_HASH_MISMATCH` on live-vs-ledger drift, and `planSites` seeds draws from the live hash. So after Q1 and Q2, a calibrated network opens a cadence cycle and then halts at the update plan. (A, inspected `network-plan.ts`)
- C also asks why only the overlap threshold resolves its marker in memory while the others force a config edit.
- A moves this to a new fork, update-plan-seed.

## Points where seats differ

- Q2: cadence identity re-derivation (B) vs audit-only identity (A,C).
