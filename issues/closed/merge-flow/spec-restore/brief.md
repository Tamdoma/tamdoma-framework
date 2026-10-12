# Brief: spec-restore

## What
Delete `resetTestSpecRoot` from `.claude/hooks/infrastructure/paths.ts`. `setTestSpecRoot` returns a restore function that puts the previous TAMDOMA_TEST_SPEC_ROOT value back, or removes the variable only when it was absent before the call. All 11 callers move to the restore in one commit: 7 hooks tests and 4 satellite-network v2 tests, found by grep.

## Why
`resetTestSpecRoot` deletes the sandbox variable that the test preload set. A later test then spawned a hook with the checkout as project dir, and `ensureSpecExists` wrote `.spec` into the real checkout. Old worktrees hid it. A fresh checkout turned main red for the whole fleet on 2026-10-10 (fixed for one caller by d78282a71). Any remaining caller can do it again.

## Done-criteria
1. No exported function in framework code removes TAMDOMA_TEST_SPEC_ROOT, and no code outside `issues/` calls `resetTestSpecRoot`. (B,C)
2. After a test sets and restores the spec root, the variable equals the value it had before, both when it was set and when it was absent.
3. A full hooks run in a fresh checkout of the leaf head leaves that checkout without a `.spec` directory. (B)
