# Brief 7 — W3-U1 run-fixtures `.claude` symlink escape (plan D5)

Worktree: `/home/ivan/.akrogon/worktrees/framework/flaky-test-fixes-u7`

## 1. Goal

`test-audit-satellite-network/test/run-fixtures.ts` symlinks the whole checkout `.claude` dir into each scratch repo (line ~78), so `validateSyntheticEnumDiscovery`'s write of `.claude/skills/_enum-inventory-synthetic/` lands in the real checkout. Make `.claude` a real directory in the scratch with per-entry symlinks so the synthetic write stays inside the scratch. Plan decision **D5**.

## 2. Acceptance criteria

1. `scratchRoot/.claude` is a real directory; each committed `.claude` child needed by the fixtures is symlinked in individually (or the specific paths fixtures touch are materialized) so reads still see the real skill tree.
2. `validateSyntheticEnumDiscovery`'s synthetic skill dir is created under `scratchRoot/.claude/skills/` inside the scratch, not through a symlink into the checkout.
3. `walkFiles`/`discoveredClosedSetSurfacePaths` still find the synthetic fixture (the real-dir + per-entry symlinks preserve the traversal).
4. `bun test ./.claude/hooks/tests/scratch-root-inventory.test.ts -t 'symlinked .claude escape'` goes green (do not edit the test).
5. The file's existing cases still pass: `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (its normal invocation) and `bun test ./.claude/hooks/tests/scratch-writer-isolation.test.ts -t 'test-audit-satellite-network-selfcheck'` unchanged.

## 3. Read-first

- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (symlink setup ~:74-82, synthetic write ~:277-283, `validateSyntheticEnumDiscovery`)
- `.claude/skills/test-audit-satellite-network/test/transient-fs.ts` (`walkFiles` symlink-following behavior — it follows dir symlinks)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Files this unit owns:
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`

Interfaces kept: exported fixture functions, case names, `--selfcheck` exit contract. `node_modules` symlink unchanged.

## 5. Do-not

- Do not change which `.claude` entries the fixtures can read; materialize/link the same surface.
- Do not relax the synthetic-discovery assertions.
- Do not edit test files outside this one (`transient-fs.ts` is shared — only touch it if the walk genuinely needs it, and report why).
- Return a mismatch with evidence instead of widening scope; exception is a revised brief from A.

## 6. Ordered steps

1. Replace the whole-dir `.claude` symlink with `mkdirSync(scratch/.claude)` + per-entry symlinks of the checkout's `.claude` children (keep the same traversal visibility as today).
2. Ensure `scratch/.claude/skills/` exists as a real dir so the synthetic write stays in scratch.
3. Run the fixture file; confirm the audit's `.claude`-escape test is green and no `_enum-inventory-synthetic` appears under the checkout `.claude/skills`.
4. Run the selfcheck isolation selector green.

Advisory size: 1 file, under ~30 turns.

## 7. Commands

Resolved changed-test command (from the worktree root, `AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9`):

```bash
AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9 akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run test:changed'"'"''
```

## 8. Done-when / report

Symlink escape closed, audit check green; commit names the scratch layout change. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
