# Implementation report: gate-surface-prune

Commit: `6850b298d` on `gate-surface-prune` (base `e29d584ff`).

## What landed

- `gates.ts`: deleted `createGate`, `consumeGate`, `clearGate`, `updateGateStatus`, `getRemainingTTL`, `isGateExpired`, `toLegacyFormat`; `getTiming` exported (D1, D2).
- `hook-state-gates.ts`: dropped `TIMING_DEFAULTS` import and local `getTiming`; TTL constants resolve via `gates.getTiming` (D2).
- `gates.test.ts`: rewritten on `Gate` literals — `isGateActive` (active, expired, consumed, null, pending), `fromLegacyFormat` null, TTL values 1800000/300000 (D3).
- `checksums.json`: regenerated as last write before commit (D4).

## Evidence

- `grep -rn 'createGate\|consumeGate\|clearGate\|updateGateStatus\|getRemainingTTL\|isGateExpired\|toLegacyFormat' .claude/ integrations/ shared/ package.json` → no matches (exit 1).
- `bun test ./.claude/hooks/tests/gates.test.ts` → 7 pass, 0 fail.
- `bun run hooks:selftest` → 1339 pass, 0 fail across 91 files.
- `bun run hooks:parity` → 13 pass, 0 fail.
- `bun run contracts:verify` → ok (pre-existing warnings on malformed `outputs_written` in test-audit-backlink-portfolio skills).
- `bun run hooks:typecheck` → clean.

## Known limitations

`getTiming`'s `|| 300000` fallback is unreachable for the two live keys; kept because removing it would change `fromLegacyFormat` semantics for future keys (plan note).

## Unverified criteria

None.
