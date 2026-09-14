# Brief: state-core-trims

## What
In `.claude/hooks/infrastructure/hook-state-checkpoint.ts` the Pending Checkpoint section regex written at two sites becomes one module constant. In `.claude/hooks/infrastructure/hook-state-core.ts` the one-key `ENFORCEMENT_DEFAULTS` map and `getEnforcement` become `const LOCK_STALE_THRESHOLD_MS = 10000` with the dead `|| 10000` removed, the cwd-relative `STATE_PATH` export and its re-export in hook-state.ts are deleted, and `acquireLock` allocates its wait buffer once outside the retry loop.

## Why
Audit S4, S9, S10, C3: duplicated literal, dead indirection, a misleading export with no consumer, and a per-retry allocation.

## Done-criteria
1. `grep -n 'Pending Checkpoint' .claude/hooks/infrastructure/hook-state-checkpoint.ts` shows one regex literal; both replace paths use it.
2. `ENFORCEMENT_DEFAULTS`, `getEnforcement` and the exported `STATE_PATH` no longer appear in hook-state-core.ts or hook-state.ts; `bun run hooks:typecheck` passes.
3. `acquireLock` retry interval, stale threshold (10000 ms) and timeout are unchanged; hook-state.test.ts concurrency cases pass.
4. Local `STATE_PATH` constants in tests and `.claude/hooks/tests/harness/run-hook.ts:66` are untouched.
5. `bun run hooks:parity` and `bun run contracts:verify` pass.
6. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after rebase; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

Credentials: none. This leaf reads no env value, key or login.
