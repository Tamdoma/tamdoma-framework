# Implementation brief: gate-surface-prune

## 1. Goal

Apply plan.md D1–D4: delete seven test-only helpers from `gates.ts`, export `getTiming` and drop the duplicate in `hook-state-gates.ts`, and rewrite `gates.test.ts` on `Gate` literals. Pure prune — zero behavior change.

## 2. Acceptance criteria

1. `grep -rn 'createGate\|consumeGate\|clearGate\|updateGateStatus\|getRemainingTTL\|isGateExpired\|toLegacyFormat' .claude/ integrations/ shared/ package.json` returns no matches outside `issues/` records.
2. `hook-state-gates.ts` has no local `getTiming` and no `TIMING_DEFAULTS` import; `PENDING_HALT_TTL_MS` and `PARALLEL_OVERRIDE_TTL_MS` resolve through `gates.getTiming` to 1800000 and 300000.
3. `bun test ./.claude/hooks/tests/gates.test.ts` passes, covering `isGateActive` (active, expired, consumed, null, pending), `fromLegacyFormat` null case, and both TTL values.
4. `bun run hooks:parity` and `bun run contracts:verify` pass.

## 3. Read-first

- `.claude/hooks/infrastructure/gates.ts` (whole file)
- `.claude/hooks/infrastructure/hook-state-gates.ts` (whole file)
- `.claude/hooks/tests/gates.test.ts` (whole file)
- `.claude/hooks/types/index.ts` (`Gate`, `GateStatusValue` at :102–127)
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

- `gates.ts`: delete `createGate`, `consumeGate`, `clearGate`, `updateGateStatus`, `getRemainingTTL`, `isGateExpired`, `toLegacyFormat`. Add `export` to `getTiming` (:21). Keep `TIMING_DEFAULTS`, `GATE_TYPES`, `GATE_STATUS`, `isGateActive`, `fromLegacyFormat`, `LegacyGateFields`, the `Gate`-family type imports, and the `require.main` CLI block.
- `hook-state-gates.ts`: delete the `TIMING_DEFAULTS` import (:9) and the local `const getTiming` (:16). `PENDING_HALT_TTL_MS` (:19) and `PARALLEL_OVERRIDE_TTL_MS` (:75) call `gates.getTiming` via the existing `import * as gates`.
- `gates.test.ts`: import only `isGateActive`, `fromLegacyFormat`, `GATE_STATUS`, `type Gate` from `../infrastructure/gates`, plus `PENDING_HALT_TTL_MS`, `PARALLEL_OVERRIDE_TTL_MS` from `../infrastructure/hook-state-gates`. Delete every test that exercises a removed helper. Survivors build `Gate` literals directly: `{type, status, clearOn, createdAt, expiresAt, metadata}` — e.g. expired is `expiresAt: Date.now() - 1000`, consumed is `status: GATE_STATUS.CONSUMED`. Keep `isGateActive` cases (active, expired, consumed, null, pending) and `fromLegacyFormat` null case; add one test asserting `PENDING_HALT_TTL_MS === 1800000` and `PARALLEL_OVERRIDE_TTL_MS === 300000`. Update the file header comment to name the surviving surface.

Interface: `getTiming(key: string): number` becomes an export of `infrastructure/gates`; TTL constant names, values and facade re-exports are unchanged.

## 5. Do-not, reasons and exceptions

- Do not touch `hook-state.ts`, `hook-state-core.ts` or any other file — sibling leaves own those surfaces; exception: none.
- Do not change TTL values, `GATE_TYPES`, `GATE_STATUS`, or `isGateActive`/`fromLegacyFormat` logic — behavior must be identical; exception: none.
- Do not regenerate `checksums.json` — B does that as the last write after your return; exception: none.
- Do not add tests for deleted helpers or keep `createGate` as a test fixture — the brief requires literal `Gate` objects; exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: exclusions exist because sibling leaves own adjacent surfaces, checksums must be the final write, and this leaf is a pure prune. The only exception path is a revised brief from B.

## 6. Ordered steps

1. `gates.ts` — delete the seven helpers, export `getTiming` (criterion 1).
2. `hook-state-gates.ts` — drop `TIMING_DEFAULTS` import and local `getTiming`; TTL constants call `gates.getTiming` (criterion 2).
3. `gates.test.ts` — rewrite per section 4 (criteria 1, 3).
4. Run commands in section 7; paste results.

Advisory size: 3 files, under 15 turns.

## 7. Commands

```
AKROGON_BASE=e29d584ffbb395ad83ed6921bfbd87a60024363c
: "$AKROGON_BASE" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/gates.test.ts
```

## 8. Done-when, evidence and report

All four criteria verified with pasted command output. No user-visible flow; no end-to-end artifact required.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
