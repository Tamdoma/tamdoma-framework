# Implementation report: audit-ttl-reader

Base: `650ef456267d` (origin/main at implementation refresh). Committed head: `c87d6f386fb81877da6bb54c757ae6ac1918ef42`.
Refresh: branch rebased 538f99ce31 → 650ef45626 at pass start (test commit re-applied as `13bb1efb91`); no further movement. No conflicts.

## Changed files and reasons

- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — new exported `auditEvidenceTtlDays` reader (D1): configured value else nested schema default via `satelliteConfigSchemaDefault('strategy.audit_evidence_ttl_days')`, refusing non-positive-integers with a plain `Error` naming the field; `SatelliteNetworkConfig.strategy.audit_evidence_ttl_days` made optional (D4) with `undefined` added to the strategy index signature (the TS2411 consequence of the optional field, matching the repo's existing index-signature pattern).
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — gate resolves `ttlDays` through the reader and the comparison fails closed: `!(now - completedAt <= ttlMs)` (D3); stale message unchanged except `ttl_days` now prints the resolved value.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — private `attestationTtlDays` deleted; `attestedRows` resolves through the shared reader with the refusal translated at the single call site to `AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days')` (D2). The `satelliteConfigSchemaDefault` import stays: it is still used at line ~335 for the overlap threshold policy.
- `.claude/hooks/tests/resolve-gate.test.ts`, `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`, `.claude/workspaces/seo/satellite-network/test/audit-ttl-reader.test.ts` — planned tests, committed in `13bb1efb91` before product code (see plan.md).

Serial-solo run per plan D7 (two one-unit waves, compile-gap ordered); no workers, no sub-briefs.

## Deviations from plan

None. D2 was implemented inline inside `attestedRows` (no helper function) — same semantics, smaller form. The `satelliteConfigSchemaDefault` import was not dropped because line 335 still uses it; plan said "drops if unused".

## Proof results (all on committed head c87d6f386f unless noted)

### C1 — gate TTL default (brief criterion 1)

Command: `bun test --isolate ./.claude/hooks/tests/resolve-gate.test.ts`
Result: green, 42 pass / 0 fail in 4.29 s — `check c1-gate-proof: 0 implementation/check-c1-gate-proof-1796209150454-3199274.log`. Red at base recorded in plan.md (`check c1-gate-stale: 1`: approval accepted an audit 31 days old under the NaN bug). The same file's run covers the 31-day refusal naming `ttl_days=30` and the 29-day approval.
Wall time: seconds (size "seconds" in plan).

### C2 — reader refusal, audit halt, schema first (brief criterion 2)

Command: `bun test ./.claude/workspaces/seo/satellite-network/test/audit-ttl-reader.test.ts`
Result: green, 5 pass / 0 fail — `check c2-reader-proof: 0 implementation/check-c2-reader-proof-1796209155985-3201223.log` (reader refuses 0/-1/1.5/'30' naming the field; omitted field and omitted strategy resolve 30; configured 14 wins; readSatelliteConfig schema-refuses all four first).
Command: `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`
Result: green, 30 pass / 0 fail — `check c2-c5-audit-proof: 0 implementation/check-c2-c5-audit-proof-1796209157081-3201362.log` (the extended `not a positive integer` case covers 0, -1, 1.5, '30', null halting `AuditHalt` MISSING_INPUTS naming the field).
Violation-probe reds recorded in plan.md (c2-audit-halt-violation, c2-schema-violation).
Wall time: seconds each.

### C3 — unparseable completed_at (brief criterion 3)

Same command and log as C1: the `does not parse` test passes in the full-file green run. Red at base recorded in plan.md (`check c3-gate-unparseable: 1`: approval accepted the unparseable timestamp).

### C4 — type and grep fact (brief criterion 4)

- `bun run hooks:typecheck` — green: `check probe-bunrun-ver: 0 implementation/check-probe-bunrun-ver-1796209089825-3188774.log` (run on the working tree before the final commit; the tree then committed unchanged — same content). Also covered by `verify cheap` below, which runs both typechecks on the committed head: `verify cheap: 0 implementation/check-cheap-1796209216790-3203444.log`.
- `bun run skills:typecheck` — green: `check c4-skills-typecheck: 0 implementation/check-c4-skills-typecheck-1796209143707-3198140.log` (same working-tree note; also covered by verify cheap on the head).
- Grep proof: `grep -rn "attestationTtlDays" .claude/` (excluding node_modules) — no matches, exit 1. `attestationTtlDays` no longer exists anywhere.
- Note: two earlier run-check invocations of the typecheck (`bun run`/`bunx` forms) stalled past their tool timeouts with no output; a direct `node_modules/.bin/tsc` run proved green in 12.7 s real time (`check probe-tsc-direct: 0 implementation/check-probe-tsc-direct-1796209069196-3187949.log`) and the exact `bun run` forms then also ran green. Judged transient host load, not a product or command problem, since the identical commands later passed. Wall time: typechecks ~13 s each (size "minutes" in plan — actual seconds).

### C5 — existing TTL-setting tests unchanged (brief criterion 5)

No existing test file content changed except the two planned, cited extensions (Test-Change trailers on `13bb1efb91`). Full-file greens: resolve-gate.test.ts 42/42 and dilutor-liveness.test.ts 30/30 (logs above) include every pre-existing TTL-setting test in both files unchanged. The wider TTL-touching suites run under the configured `cheap` check (green below) and the merge suite.

## Configured checks

`akrogon verify` on committed head c87d6f386f: `verify setup: 0`, `verify cheap: 0`, receipt `verify leaf c87d6f386fb81877da6bb54c757ae6ac1918ef42: green`. Cheap duration ~22.6 s per the check_end row pattern; actual wall ~4.5 min for the whole verify command including setup.

## Commands run (kept output)

All run through `akrogon run-check` or `akrogon verify`; logs cited inline above. No paid launches, no live credentials, no grants needed or used. `akrogon status` showed no Missing lines; nothing operator-only was encountered.

## Known limitations / unverified criteria

None. All five done-criteria proven. The other raw-read defaulted fields (`lighthouse_sample_size_per_site`, `lighthouse_floors`) stay raw-read per the locked exclusion; the lesson line stays.
