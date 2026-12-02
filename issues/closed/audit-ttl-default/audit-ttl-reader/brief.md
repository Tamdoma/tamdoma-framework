# Brief: audit-ttl-reader

## What

One reader for `strategy.audit_evidence_ttl_days`, exported from `workspaces/seo/satellite-network/scripts/satellite-ledger.ts`: the configured value, else the schema default, refusing anything that is not a positive integer. `admin-satellite-approve/scripts/resolve-gate.ts` and `test-audit-satellite-network/scripts/audit-core.ts` both call it, and `audit-core.ts` `attestationTtlDays` is deleted. The config type marks the field optional, and the gate's stale-audit comparison refuses when its arithmetic is not a number.

Observable result: approving a network whose config omits the TTL, with an audit completed 31 days ago, is refused with `SATELLITE_APPROVAL_STALE_AUDIT` naming 30 days.

## Why

The schema marks the TTL optional with default 30, and configs are read as raw JSON with no default applied. `resolve-gate.ts` multiplies the raw value, gets `NaN`, and `now - completedAt > NaN` is false, so an audit of any age passes the approval gate (#990). `audit-core.ts` already resolves the default in its own private helper, so the same rule lives in two places and one copy is wrong. The type says the field is always present, so the compiler could not catch the raw read.

## Done-criteria

1. Approving a network built from the shipped example config with `strategy.audit_evidence_ttl_days` removed and an audit completed 31 days before now is refused with `SATELLITE_APPROVAL_STALE_AUDIT` and the message shows 30 days; the same audit 29 days old passes the TTL check. Proof: own test at `resolve-gate.ts`, red on the base.
2. The exported reader refuses a TTL of 0, -1, 1.5 or a string with a plain error naming `strategy.audit_evidence_ttl_days`, and the audit, which reads its config raw, still halts on them with `AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days')`. The gate never sees them: `readSatelliteConfig` refuses them by schema (`SATELLITE_CONFIG_SCHEMA_MISMATCH`) first. Proof: own test at the reader and at the audit. (A,B,C)
3. A readiness record whose `network_audit_completed_at` does not parse is refused by the gate, never passed. Proof: own test at `resolve-gate.ts`, red on the base.
4. `attestationTtlDays` no longer exists; `SatelliteNetworkConfig.strategy.audit_evidence_ttl_days` is optional and `bun run hooks:typecheck` and `bun run skills:typecheck` pass. Proof: typecheck run plus repo grep in the implementation report.
5. Existing audit and gate tests that set the TTL keep passing unchanged. Proof: those tests.
