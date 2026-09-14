# Plan: state-core-trims

Debate is off (`debate: "no"`); this synthesis is direct from brief and design.

## Decisions

- D1: In `hook-state-checkpoint.ts`, hoist the duplicated literal `/\n## Pending Checkpoint[\s\S]*?(?=\n## |$)/` (lines 62 and 87) into one module-scope constant `PENDING_CHECKPOINT_PATTERN` placed above `syncPendingCheckpointToStateMd`; both `pendingCheckpointPattern` and `pendingPattern` call sites use it. The `## Next Action` regex stays inline — it occurs once.
- D2: In `hook-state-core.ts`, delete `ENFORCEMENT_DEFAULTS` and `getEnforcement`; rename `LOCK_STALE_THRESHOLD` to `const LOCK_STALE_THRESHOLD_MS = 10000` and update its single use in `acquireLock`. The dead `|| 10000` fallback goes away with the getter.
- D3: Delete the exported `STATE_PATH` from `hook-state-core.ts` and remove `STATE_PATH` from the re-export list in `hook-state.ts:39`. Verified: no file imports `STATE_PATH` from either module; the only other `STATE_PATH` identifiers are local constants in tests and `tests/harness/run-hook.ts:66`, which stay untouched. Keep the `path` import — `path.dirname` still uses it.
- D4: In `acquireLock`, allocate `new Int32Array(new SharedArrayBuffer(4))` once before the `while` loop and reuse it in `Atomics.wait`. `Atomics.wait` does not consume or mutate the buffer, so reuse is safe. Timeout (5000), retry interval (50), and stale threshold (10000) are unchanged.
- D5: `.claude/hooks/checksums.json` is regenerated via `bun .claude/hooks/scripts/generate-checksums.ts` as the last write before the final commit, and again after any rebase. Never hand-edit.

## Read-first

- `issues/open/muse-audit-fixes/hook-state-integrity/state-core-trims/brief.md`
- `issues/open/muse-audit-fixes/hook-state-integrity/state-core-trims/design.md`
- `.claude/hooks/infrastructure/hook-state-core.ts`
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`
- `.claude/hooks/infrastructure/hook-state.ts` (re-export list only)
- `.claude/hooks/tests/hook-state.test.ts` (lock-ownership describe, lines ~410–575)

## Interfaces

None. No signature changes; `STATE_PATH` removal deletes an unused export, and `LOCK_STALE_THRESHOLD` was module-private.

## Ordered checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `.claude/hooks/infrastructure/hook-state-checkpoint.ts` | Add `PENDING_CHECKPOINT_PATTERN` constant; replace both literals | brief 1 |
| 2 | `.claude/hooks/infrastructure/hook-state-core.ts` | Remove `ENFORCEMENT_DEFAULTS`, `getEnforcement`, `STATE_PATH`; rename to `LOCK_STALE_THRESHOLD_MS = 10000`; hoist wait buffer in `acquireLock` | brief 2, 3 |
| 3 | `.claude/hooks/infrastructure/hook-state.ts` | Drop `STATE_PATH` from the `hook-state-core` re-export | brief 2 |
| 4 | `.claude/hooks/checksums.json` | Regenerate last, after all edits and any rebase | brief 6 |

## Verification

1. `grep -n 'Pending Checkpoint' .claude/hooks/infrastructure/hook-state-checkpoint.ts` — one regex literal; both replace paths reference the constant.
2. `grep -n 'ENFORCEMENT_DEFAULTS\|getEnforcement\|STATE_PATH' .claude/hooks/infrastructure/hook-state-core.ts .claude/hooks/infrastructure/hook-state.ts` — no matches.
3. `bun run hooks:typecheck` — passes.
4. `bun test ./.claude/hooks/tests/hook-state.test.ts` — passes, including `lock-ownership` cases (write aborts on foreign lock, stale lock cleanup, concurrent writers produce valid JSON).
5. `bun test ./.claude/hooks/tests/declared-output-window.test.ts` — passes.
6. `bun run hooks:parity` and `bun run contracts:verify` — pass.
7. After final commit: `bun .claude/hooks/scripts/generate-checksums.ts` produces no diff to committed `checksums.json`.

## Notes

- No brief/design conflict.
- Open limitation: `acquireLock` still logs non-EEXIST lock errors per retry; out of scope.
- No dependencies on sibling leaves; this leaf touches none of their surfaces.
