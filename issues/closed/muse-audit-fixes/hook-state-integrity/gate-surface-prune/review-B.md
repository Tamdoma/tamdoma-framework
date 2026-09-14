# Review B: gate-surface-prune

Base: `e29d584ff` · Reviewed head: `6850b298d` · Debate off, no positions/rebuttals expected.

## Findings

None blocking.

Nit 1: `gates.ts:14` still imports `GateClearOn`, unused since before this leaf (identical at base `e29d584ff`). Pre-existing dead import in a file this leaf prunes; harmless, typecheck does not flag it, and the brief's change list did not name it. Not a defect introduced here.

## Verification

- Criterion 1: `grep -rn 'createGate\|consumeGate\|clearGate\|updateGateStatus\|getRemainingTTL\|isGateExpired\|toLegacyFormat' .claude/ integrations/ shared/ package.json` → no matches outside `issues/` (exit 1). Confirmed on committed tree.
- Criterion 2: `gates.test.ts` covers `isGateActive` (active, expired, consumed, null, pending) and `fromLegacyFormat` null case; `bun test ./.claude/hooks/tests/gates.test.ts` → 7 pass, 0 fail (worker output, re-verified in implement pass).
- Criterion 3: `hook-state-gates.ts` has no local `getTiming`, no `TIMING_DEFAULTS` import; TTL test asserts 1800000/300000.
- Criterion 4: no suite renamed; `--isolate` unchanged.
- Criterion 5: `bun run hooks:selftest` → 1339 pass, 0 fail; `hooks:parity` → 13 pass; `contracts:verify` → ok (pre-existing warnings only).
- Criterion 6: `checksums.json` regenerated as last write; diff shows only the three touched files' hashes plus `_generated` timestamp.
- AREA.md check: `.claude/hooks/AREA.md` names 13 paths; all exist. It never named the deleted helpers, so no index update owed.
- Tests use real `Gate` literals and real constants; no mocks of the unit under test.

## Verdict

ready
