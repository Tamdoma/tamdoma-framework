# Design: audit-ledger-seed

## Binding decisions, verbatim

Source: `issues/chart/satellite-binding-seed/forks/binding-seed.md`, Taken, A's pick under autopilot, 2026-10-24.

- Q1 (1a): the audit seeds `siteSeed` from the ledger `config_hash`. Entity intake, persona_id and effective geography stay live, so a real identity edit still halts `IDENTITY_BINDING_MISMATCH`. A missing or non-string ledger `config_hash` halts naming the field, with no live fallback, proven by a case where the live hash would have matched. The audit writes no ledger, config or schema bytes. Reason: the planner seeded from that value, so it is the only seed the audit can honestly re-derive; removes the class rather than listing fields. Rejected: live hash (the defect, contradicts `resolvePreflight`); identity-only hash (matches no existing network, re-hashes every network, the family legacy-config-compat rejected).
- Lock carried: operator 2026-09-13 "4a": nothing is migrated, normalized or rewritten.

Source: `forks/update-plan-seed.md`, Taken, Q3: pending non-overlap calibration markers keep halting `THRESHOLDS_NOT_CALIBRATED`, and the schema gains no defaults. This leaf leaves `resolvePreflight` unchanged.

Excluded here: binding-seed Q2 (cadence halt) and update-plan-seed Q1/Q2 (init, update plan, research previews) are owned by `update-cycle-seed`. An identity edit on a site outside an open update cycle is never refused by the update plan (it plans only affected sites). This leaf's criterion 2 is what refuses it at network-build.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf: no model or outside stage, no live run, no machinery. Proof is the audit's own tests in `test-audit-satellite-network/test/` at the `auditContract` boundary. Criteria 1 and 3 are behavior changes, red on the base and green after. `run-fixtures.ts` derives expected bindings from a live hash today, so its expectation is false after this leaf. Change it with its reason, keeping independent expected results (a fixture binding written from a recorded plan-time hash, not recomputed by the code under test). Criteria 2 and 4 are kept failures and kept behavior. Reuse existing tests that assert the code and site.

## Leaf architecture

Owned surfaces: `test-audit-satellite-network/scripts/audit-core.ts` (`identityBindingFor` and the ledger read it needs) and its tests.

- Seed source: the ledger at the handoff's `ledger_path`. `auditContract` already halts `MISSING_INPUTS` without `ledger_path`, and `render-sites.ts` sets it on both audit handoffs (A, inspected). Do not copy `validateLedgerDeliverables`' silent return on a missing ledger.
- Unchanged: `identityBindingHash` in `arch-plan-satellite-network/scripts/schema-mapper.ts`, `siteSeed` in `init.ts`, and the live identity inputs (`site.entity_intake`, `persona.persona_id`, effective geography).
- Consumers of the changed state: the network-build audit (`render-sites.ts` handoffs) and the update-cycle audit. Both now accept non-identity edits. `update-cycle-seed` keeps the update plan writing bindings from the same ledger seed, so both sides agree.
- Open for the plan: whether any other audit check hashes the live config and compares it to a planned artifact. List each one found, and change only identity-binding seed reads.
