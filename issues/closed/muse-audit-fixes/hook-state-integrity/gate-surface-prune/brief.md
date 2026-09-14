# Brief: gate-surface-prune

## What
`.claude/hooks/infrastructure/gates.ts` keeps `fromLegacyFormat`, `isGateActive`, `TIMING_DEFAULTS`, `GATE_TYPES`, `GATE_STATUS` and one exported `getTiming`; `createGate`, `consumeGate`, `clearGate`, `updateGateStatus`, `getRemainingTTL`, `isGateExpired` and `toLegacyFormat` are deleted with their test cases. `.claude/hooks/infrastructure/hook-state-gates.ts` imports the shared `getTiming` instead of its local copy. Surviving `isGateActive` and `fromLegacyFormat` tests keep their assertions with fixture setup rewritten to build gate objects directly instead of calling `createGate`.

## Why
Audit S18, S19: seven helpers are exercised only by their own tests, and two `getTiming` copies differ only in fallback (300000 vs 0) for keys that never miss.

## Done-criteria
1. No live code, test or README under `.claude/`, `integrations/`, `shared/` or `package.json` imports or calls the seven deleted helpers (grep; the chart, intake, issue records and `muse-audit.md` are excluded because they are immutable records).
2. `.claude/hooks/tests/gates.test.ts` still covers `isGateActive` (active, expired, consumed) and `fromLegacyFormat` (null case at the current :99) and passes.
3. `hook-state-gates.ts` has no local `getTiming`; the two live keys `pending_halt_ttl_ms` and `parallel_override_ttl_ms` resolve to 1800000 and 300000 as before (assert in the test).
4. Closed hook-test-consolidation lock holds: no test suite renamed, bun:test isolation unchanged.
5. `bun run hooks:parity` and `bun run contracts:verify` pass.
6. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after rebase; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

Credentials: none. This leaf reads no env value, key or login.
