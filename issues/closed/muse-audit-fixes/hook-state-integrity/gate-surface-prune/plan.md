# Plan: gate-surface-prune

Debate is off (`debate: "no"`); this synthesis is direct from brief and design.

## Decisions

- D1: In `.claude/hooks/infrastructure/gates.ts`, delete `createGate`, `consumeGate`, `clearGate`, `updateGateStatus`, `getRemainingTTL`, `isGateExpired` and `toLegacyFormat`. Keep `TIMING_DEFAULTS`, `GATE_TYPES`, `GATE_STATUS`, `isGateActive`, `fromLegacyFormat`, `LegacyGateFields` and the `require.main` CLI block (it references only `GATE_TYPES`/`GATE_STATUS`). Verified by grep: the seven helpers have no callers outside `gates.ts` and `gates.test.ts`; `updateGateStatus` and `getRemainingTTL` are not even tested.
- D2: Export `getTiming` from `gates.ts` (currently module-private at :21, fallback `|| 300000`). In `hook-state-gates.ts`, delete the local `getTiming` (:16, fallback `|| 0`) and the `TIMING_DEFAULTS` import (:9); `PENDING_HALT_TTL_MS` and `PARALLEL_OVERRIDE_TTL_MS` call `gates.getTiming` through the existing `import * as gates` namespace. The fallback difference is dead: both live keys are always present in `TIMING_DEFAULTS`, so neither fallback can fire.
- D3: Rewrite `.claude/hooks/tests/gates.test.ts` to import only `isGateActive`, `fromLegacyFormat`, `GATE_STATUS` and `type Gate` from `../infrastructure/gates`, plus `PENDING_HALT_TTL_MS` and `PARALLEL_OVERRIDE_TTL_MS` from `../infrastructure/hook-state-gates`. Delete every test exercising a removed helper. Surviving tests build `Gate` literals directly (`{type, status, clearOn, createdAt, expiresAt, metadata}`) instead of calling `createGate`: `isGateActive` covers active, expired (`expiresAt: Date.now() - 1000`), consumed, null and pending; `fromLegacyFormat` keeps the null case. Add one test asserting `PENDING_HALT_TTL_MS === 1800000` and `PARALLEL_OVERRIDE_TTL_MS === 300000`. Importing `hook-state-gates` is side-effect free: its module level is const/function declarations only, and `hook-state-core` top level is `let` cache slots.
- D4: `.claude/hooks/checksums.json` is regenerated via `bun .claude/hooks/scripts/generate-checksums.ts` as the last write before the final commit, and again after any rebase. Never hand-edit.

## Read-first

- `issues/open/muse-audit-fixes/hook-state-integrity/gate-surface-prune/brief.md`
- `issues/open/muse-audit-fixes/hook-state-integrity/gate-surface-prune/design.md`
- `.claude/hooks/infrastructure/gates.ts`
- `.claude/hooks/infrastructure/hook-state-gates.ts`
- `.claude/hooks/tests/gates.test.ts`
- `.claude/hooks/types/index.ts` (`Gate`, `GateStatusValue` at :102–127)

## Interfaces

- `getTiming(key: string): number` becomes an export of `infrastructure/gates`; consumed by `hook-state-gates` via the existing `gates` namespace import.
- `PENDING_HALT_TTL_MS` / `PARALLEL_OVERRIDE_TTL_MS` keep their names, values and re-export through `hook-state.ts`; no consumer-visible change.

## Ordered checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `.claude/hooks/infrastructure/gates.ts` | Delete the seven helpers; add `export` to `getTiming` | brief 1 |
| 2 | `.claude/hooks/infrastructure/hook-state-gates.ts` | Drop `TIMING_DEFAULTS` import and local `getTiming`; TTL constants call `gates.getTiming` | brief 3 |
| 3 | `.claude/hooks/tests/gates.test.ts` | Remove deleted-helper tests; rewrite survivors on `Gate` literals; add TTL assertions | brief 2, 3, 4 |
| 4 | `.claude/hooks/checksums.json` | Regenerate last, after all edits and any rebase | brief 6 |

## Verification

1. `grep -rn 'createGate\|consumeGate\|clearGate\|updateGateStatus\|getRemainingTTL\|isGateExpired\|toLegacyFormat' .claude/ integrations/ shared/ package.json` — no matches outside `issues/` records.
2. `grep -n 'getTiming\|TIMING_DEFAULTS' .claude/hooks/infrastructure/hook-state-gates.ts` — no local `getTiming`, no `TIMING_DEFAULTS` import.
3. `bun test ./.claude/hooks/tests/gates.test.ts` — passes; covers `isGateActive` (active, expired, consumed, null, pending), `fromLegacyFormat` null case, and both TTL values.
4. `bun run hooks:selftest` — passes (suite-level isolation unchanged, no suite renamed).
5. `bun run hooks:parity` and `bun run contracts:verify` — pass.
6. After final commit: `bun .claude/hooks/scripts/generate-checksums.ts` produces no diff to committed `checksums.json`.

## Notes

- No brief/design conflict.
- Open limitation: `getTiming`'s `|| 300000` fallback is now the single copy but still unreachable for the two live keys; removing it would change `fromLegacyFormat` semantics for hypothetical future keys, so it stays.
- Sibling `locked-state-mutations` also owns `hook-state-gates.ts` (write routing). If it merges first, rebase and re-resolve the import block, then rerun checksum generation per D4.
