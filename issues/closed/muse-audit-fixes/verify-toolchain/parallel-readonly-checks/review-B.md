# Review B: parallel-readonly-checks

Base: 3d2c2b9870c77b5b578c4bad92d54f17c8487d53
Reviewed head: 51c9ebfa7 (leaf branch `parallel-readonly-checks`)

## Scope reviewed

`git diff HEAD~1 HEAD`: `package.json` (one script line), `.claude/hooks/tests/run-with-root-state-guard.test.ts` (+38), `.claude/hooks/checksums.json` (regenerated). No `issues/` paths on the branch.

## Criteria check

1. Same script set: before/after lists in `implementation/brief.md` section 8 verified against the diff — identical 56 checks; only the three read-only steps regrouped into `bun run --parallel --no-exit-on-error skills:typecheck fingerprint:typecheck lint` after `hooks:verify:core`. Holds.
2. Fixture test runs `bun run --parallel --no-exit-on-error` through the guard (`runGuard` with `cwd: root`), asserts exit 7, `slow-done.txt` side effect, and no preservation violation. Policy stated in test name and assertions. Holds.
3. `hooks:verify:core` untouched, still starts with `bun run hooks:typecheck`; `bun run hooks:verify` ran green with typecheck first. Holds.
4. `bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts`: 23 pass, 0 fail. No nested guard — fixture calls the guard script directly. Holds.
5. `bun run hooks:parity` 13/0 and `bun run contracts:verify` ok, rerun by B. Holds.

## Verification evidence

- Red→green demonstrated: new structural assertion failed before the package edit (22 pass, 1 fail), all green after.
- Live `bun run framework:verify`: parallel group ran, `skills:typecheck`/`fingerprint:typecheck` done, `lint` exited 1, parent exited 1 after all children settled — `--no-exit-on-error` semantics confirmed in production shape.
- Checksums: recorded hash for `tests/run-with-root-state-guard.test.ts` matches `sha256` of the file on disk; other diff lines are readdir-order shuffling only.
- `runGuard` signature change is backward compatible (optional `cwd` defaults to `sourceRoot`); all existing call sites unchanged.

## Findings

- N1 (Nit): `bun run lint` fails at base 3d2c2b98 with pre-existing biome errors in untouched files (`useNodejsImportProtocol` across `.claude/hooks/infrastructure/*`, deprecated `biome.json` field). Verified identical with the leaf diff stashed. Consequence: `framework:verify` exits 1 at the lint child until base lint is repaired — outside this leaf's scope, and the parallel mechanism itself is verified by the run.
- N2 (Nit): the worktree shipped without `node_modules`; `bun install` was required before `lint` could execute at all. Environment note only.

## Verdict

ready
