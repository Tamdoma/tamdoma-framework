# Implementation brief: state-core-trims

## 1. Goal

Apply plan.md D1–D4: deduplicate the Pending Checkpoint regex, replace the enforcement map with one constant, delete the unused `STATE_PATH` export, and hoist the lock wait buffer. Pure trim — zero behavior change.

## 2. Acceptance criteria

1. `grep -n 'Pending Checkpoint' .claude/hooks/infrastructure/hook-state-checkpoint.ts` shows one regex literal; both replace paths use the shared constant.
2. `ENFORCEMENT_DEFAULTS`, `getEnforcement`, and exported `STATE_PATH` no longer appear in `hook-state-core.ts` or `hook-state.ts`; `bun run hooks:typecheck` passes.
3. `acquireLock` retry interval (50ms), stale threshold (10000ms) and timeout (5000ms) unchanged; `bun test ./.claude/hooks/tests/hook-state.test.ts` passes including lock-ownership cases.
4. Local `STATE_PATH` constants in tests and `.claude/hooks/tests/harness/run-hook.ts:66` untouched.
5. `bun run hooks:parity` and `bun run contracts:verify` pass.

## 3. Read-first

- `.claude/hooks/infrastructure/hook-state-core.ts` (whole file)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (lines 55–100)
- `.claude/hooks/infrastructure/hook-state.ts` (line 39 re-export)
- `.claude/hooks/tests/hook-state.test.ts` (lock-ownership describe, ~410–575)
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

- `hook-state-checkpoint.ts`: add module constant `PENDING_CHECKPOINT_PATTERN = /\n## Pending Checkpoint[\s\S]*?(?=\n## |$)/` above `syncPendingCheckpointToStateMd`; replace literals at ~line 62 and ~line 87. Leave the `## Next Action` regex inline.
- `hook-state-core.ts`: delete `ENFORCEMENT_DEFAULTS` map and `getEnforcement`; replace `const LOCK_STALE_THRESHOLD = getEnforcement('lock_stale_threshold_ms') || 10000;` with `const LOCK_STALE_THRESHOLD_MS = 10000;`; update its use in `acquireLock`. Delete `export const STATE_PATH = ...` line. Keep the `path` import (`path.dirname` still used).
- `hook-state-core.ts` `acquireLock`: move `const waitBuf = new Int32Array(new SharedArrayBuffer(4));` above the `while` loop; `Atomics.wait(waitBuf, 0, 0, LOCK_RETRY_INTERVAL)` unchanged inside.
- `hook-state.ts`: remove `STATE_PATH, ` from the `hook-state-core` re-export list.

No signature changes. `STATE_PATH` has no importer (verified); `LOCK_STALE_THRESHOLD` is module-private.

## 5. Do-not, reasons and exceptions

- Do not touch mutation routing, gate helpers, or any file outside the three named — sibling leaves own those surfaces; exception: none.
- Do not touch test files or `tests/harness/run-hook.ts` — their local `STATE_PATH` constants are independent; exception: none.
- Do not regenerate `checksums.json` — B does that as the last write after your return; exception: none.
- Do not change lock timing values or `Atomics.wait` semantics — behavior must be identical; exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: exclusions exist because sibling leaves own adjacent surfaces, checksums must be the final write, and this leaf is a pure trim. The only exception path is a revised brief from B.

## 6. Ordered steps

1. `hook-state-checkpoint.ts` — add constant, replace both literals (criterion 1).
2. `hook-state-core.ts` — remove map/getter/`STATE_PATH`, rename threshold constant, hoist wait buffer (criteria 2, 3).
3. `hook-state.ts` — drop `STATE_PATH` from re-export (criterion 2).
4. Run commands in section 7; paste results.

Advisory size: 3 files, under 15 turns.

## 7. Commands

```
AKROGON_BASE=e29d584ffbb395ad83ed6921bfbd87a60024363c
: "$AKROGON_BASE" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/hook-state.test.ts
bun test ./.claude/hooks/tests/declared-output-window.test.ts
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

All five criteria verified with pasted command output. No user-visible flow; no end-to-end artifact required.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
