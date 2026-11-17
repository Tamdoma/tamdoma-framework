# 2026-10-05: a leaf worktree without `bun install` fails merge checks on real imports, not on test runners

## Case

`render-ready-loud` (check.fix, merge attempt 1). The leaf worktree at `issues/worktrees/render-ready-loud` never had `bun install` run — `node_modules` absent while `package.json`/`bun.lock` declared all deps. Implement-phase checks (`hooks:selftest`, `hooks:parity`, `contracts:verify`, `test:content-quality`) all passed, because Bun executed the runners and their stdlib/local imports from its global cache. B's `framework:verify` then failed seven commands: `skills:typecheck` (`tsc` cannot resolve `markdown-it` types), renderer import tests (`Cannot find package 'markdown-it'`), a fixture symlink `EEXIST` targeting the missing `node_modules`, and the emdash cold-install test, whose scratch repo symlinks repo-root entries and therefore inherited no `node_modules` for its inner run (15 fails inside).

## Evidence

- `implementation/merge-verify.log` (leaf folder): M1-M7 failing output.
- `ls node_modules` → ENOENT; `bun install` → 599 packages; all seven commands rerun exit 0 (`$TMPDIR/rrl/*.log`).

## Learning

Passing `bun test`/`bun run` does not prove a checkout's dependencies are installed — the global cache masks a missing `node_modules` until typecheck, real `import`, or a fixture/symlink touches it. Before merge checks (and before diagnosing "no cause in diff" reds on dependency imports), verify `node_modules` exists in the worktree and run `bun install` if absent.

Applied 2026-11-17 by issues/config.yaml setup (bun install --frozen-lockfile) run by akrogon before every check and verify
