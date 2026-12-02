# Design: audit-ttl-reader

## Binding decisions, verbatim

From issues/chart/satellite-truth/forks/satellite-truth.md `## Taken` (A's picks under Full autopilot, 2026-12-02, not operator words):

- Q2 a. One exported reader in `satellite-ledger.ts`: configured value, else `satelliteConfigSchemaDefault('strategy.audit_evidence_ttl_days')`, refusing anything not a positive integer with a plain error; `resolve-gate.ts` and `audit-core.ts` call it, `audit-core.ts` `attestationTtlDays` is deleted and its caller keeps `AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days')`. The type marks the field optional. The gate comparison fails closed on `NaN` (`!(now - completedAt <= ttlMs)`), and the stale message prints the resolved days. Rejected: b (rewrites every config's canonical hash, B probe), c (second copy, the type still lies). The lesson line for learnings/history/2026-11-19-raw-config-read-skips-nested-schema-default.md stays: other defaulted fields are still read raw. Dissent: none.
- Q4 a. Three standalone issues, parallel, no blocked-by: `provider-site-links` (#998, #999), `audit-ttl-default` (#990), `armed-fetch-trap` (#994). Rejected: b. Dissent: none.

Signposts (A's under Full autopilot), issues/chart/issue-loops/forks/signposts.md `## Taken`: "1a 2a 3a 4a 5a 6a 7a." 1a: "Keep a report when current code on a live path still has the defect, and fix it by changing or deleting that code." 2a: "Narrow blocking authority to deterministic invariants read from one source of truth. Delete checks that pin source form rather than runtime behavior, and duplicate vetoes."

Operator 2026-12-02 door message 2, verbatim: "We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code."

Operator 2026-12-02, verbatim "test in the backgroun" and "this is annoying"; A's reading: no probe or test opens a visible window.

Exclusions: Ajv `useDefaults` and the other optional-with-default fields read raw (such as `lighthouse_sample_size_per_site` and `lighthouse_floors` in `audit-core.ts`) are recorded for the operator and are not this leaf's; the lesson line for learnings/history/2026-11-19-raw-config-read-skips-nested-schema-default.md stays. Provider-site citations (#998, #999) and the fetch trap (#994) belong to the sibling issues.

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

How it applies here:

- Each criterion is proven at the real caller (`resolve-gate.ts` with its existing test harness, `audit-core.ts` through its existing tests), with no model or outside call.
- Criteria 1 and 3 are bug fixes and show red on the base first.
- Criterion 1 builds its config from the shipped example (`hooks/tests/harness/satellite-config-fixture.ts` reads it) with the field removed, never from a hand-written config, so the test follows the real shape.
- Criterion 4 is a type and grep fact, read by the reviewing seat.

## Leaf architecture

Owned surfaces:

- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (the reader, the optional field type)
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`attestationTtlDays` deleted, its caller uses the reader)
- tests under `.claude/hooks/tests/` (`resolve-gate.test.ts`) and the audit's tests that cover the change; `hooks/tests/harness/satellite-config-fixture.ts` if removing the field needs a fixture option

Reader. `satelliteConfigSchemaDefault` already walks nested properties (C, final check). The reader takes the config's `strategy` (or the whole config) and returns a positive integer or throws a plain `Error` naming the field and the value. `audit-core.ts` catches only that refusal at its single call site to keep its `AuditHalt('MISSING_INPUTS', ...)` contract, or the reader's refusal carries enough for the audit to throw its halt; the plan picks the smaller form with no broad catch.

Gate. `readSatelliteConfig` validates against the schema (`integer`, `minimum: 1`) before the gate reads the TTL, so at the gate the reader only resolves an absent value. `resolve-gate.ts` computes `ttlMs` from the reader and refuses when `!(now - completedAt <= ttlMs)`, so a `NaN` from an unparsable `network_audit_completed_at` or `nowIso` refuses. The stale message prints the resolved days. (A,B,C)

Changed state and its consumers. Making the field optional surfaces every raw read of `config.strategy.audit_evidence_ttl_days` as a type error. Today's typed readers are `resolve-gate.ts` and `audit-core.ts`; `satellite-config-fixture.ts` writes the field. The audit's `AuditConfig` type is its own; the plan confirms whether it shares the ledger type. Open for the plan: any other reader the typecheck surfaces moves to the reader in this leaf.

No config file, schema or frozen hash changes.
