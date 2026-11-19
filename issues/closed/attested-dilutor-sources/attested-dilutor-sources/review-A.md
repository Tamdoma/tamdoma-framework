# Review A: attested-dilutor-sources (check.review, initial, blind)

- Base: `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d`.
- Reviewed head: `326f97557c72888ebfa27ca1b669af84e54e8583`.
- Verdict: **fix**.

## Verification evidence

- I reran nothing. The reviewed head is the head that `implementation/report.md` proves, and no code changed since.
  - `verify leaf 326f97557...: green`.
  - `check final-audit: 0` (21/0), `check final-swap: 0` (50/0) and `check final-prepass: 0` (8/0), all on `326f97557`.
- I read the whole diff `0b944b0f8..326f97557` (13 files) against the plan's decisions D1-D14, the brief's done-criteria 1-4 and the design's binding items 1-7 and exclusions.
- No new `DilutorOutcome` member was added, nothing probes at attest time, and the swap does not probe. The exclusions hold.
- Traces outside the diff:
  - **Ledger rebuilds:** `network-plan.ts:615` builds the replan ledger as `{ ...ledger, update_cycles: [] }`, so `dilutor_attestations` survives a replan just as `withdrawn_dilutors` does. No other ledger writer lists keys explicitly.
  - **URL keys:** `audit-core.ts:1127` (`citedDilutorUrls`) and `attest-dilutor.ts` both key by the raw `pages[].dilutors[].url`, so a row's `url` matches the probed row's `url`.
  - **ledger_path:** `auditContract` refuses a missing `ledger_path` (`audit-core.ts:359-361`) before `runNamedCheck` reads it.
- No `AREA.md` is in the diff.
- **Docs.** I read `check-dilutor-liveness.md`, `runbook.md` (`attest_dilutor` paragraph), `README.md:50` and `dev-render-satellite/SKILL.md:159`. Each one:
  - routes `UNVERIFIED` to `attest-dilutor.ts` and `FAILED` to `predeploy-dilutor-swap.ts`;
  - states that the row records the operator's claim;
  - matches the code.

  `DILUTOR_LIVENESS_REMEDY` (`audit-core.ts:1218-1222`) says the same. Criterion 4 holds on reading.

## Fixes

### F1: an attested URL halts `MISSING_INPUTS` on a schema-valid config that omits `strategy.audit_evidence_ttl_days`

**Defect**

- `satellite-network-config.schema.json:222-226` declares `strategy.audit_evidence_ttl_days` optional (`strategy.required` is `network_theme, site_type_distribution, authority_linking, approval_mode`), with `"default": 30`.
- The audit reads the config as raw JSON (`audit-io.ts:67-71`, no Ajv `useDefaults`).
- `attestationTtlDays` (`audit-core.ts:1224-1227`) throws `AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days')` when the field is absent.

**Realistic source**

- Both shipped example configs omit the field:
  - `examples/satellite-network-config.example.json`, which `README.md:15` calls a "Valid 5-site Chicago HVAC 2026-Q2 network config";
  - `examples/satellite-network-config.local-qa.example.json`.

  Read-back: `strategy.get('audit_evidence_ttl_days')` gives `None` for both.
- The trace on a network built from that config:
  1. The operator gets `DILUTOR_LIVENESS_UNVERIFIED`.
  2. They follow the printed remedy and run `attest-dilutor.ts`.
  3. They rerun the render or audit.
  4. `attestedRows` finds the attested URL and calls `attestationTtlDays`. That throws `MISSING_INPUTS`, a different halt, for a field the schema calls optional.

**Consequence today**

- On such a config, the remedy the halt prints leads to a second halt instead of a pass. Criterion 1 ("an attested challenge URL passes in the audit and in the render pre-pass") does not hold.
- Design binding 3 makes the window `config.strategy.audit_evidence_ttl_days`, and for this config the schema gives that value as 30.
- The repo's own rule for an omitted field with a schema default is to resolve the schema's `default` (`satellite-ledger.ts:341-349`, "One default definition", used by `resolveOverlapThreshold` at `audit-core.ts:326-338`). D8's loud halt departs from it.

**Hits**: brief criterion 1; design binding 3; plan D8.

**Suggested repair**

- When the field is absent, resolve `strategy.properties.audit_evidence_ttl_days.default` from the config schema. Keep a single definition and no copy of 30.
- Keep halting on a present value that is not a positive integer.
- `satelliteConfigSchemaDefault` reads only top-level properties, so a nested read is needed.
- This changes D8 and the expectation of the planned audit case "an attestation with no `audit_evidence_ttl_days` halts MISSING_INPUTS". That expectation correction belongs to A (`Handed to A` under check.repair). The product edit can land with it.

## Nits

- **N1.** On a site whose `dilutors.json` cites nothing (empty rows), the pre-pass appends `DILUTOR_LIVENESS_REMEDY` (attest or swap) to `<site> (no cited dilutor URLs)`, a case where neither remedy applies.
  - Deferred because the halt code and site are still right and the extra text misleads no command.
  - It would become a Fix with an operator run where that text sent someone to the wrong script.
- **N2.** Pre-existing, outside the diff: `resolve-gate.ts:181` reads `config.strategy.audit_evidence_ttl_days` raw. When the field is absent, `ttlMs` is `NaN`, `now - completedAt > NaN` is false, and audit evidence is never stale.
  - It has the same source as F1, the example configs.
  - Deferred because this leaf does not touch approval gating.
  - It becomes a Fix in a leaf that owns `resolve-gate.ts`.

## Operator actions

None.
