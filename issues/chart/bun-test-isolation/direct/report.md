# Direct report: bun-test-isolation

- base: aac40283dedd0dc1d965e7de6b30d4ea018ca723
- head: d2664bafe (test commit 23e9377a6, fix commit d2664bafe)
- runtime: project Bun 1.4.3-canary.1+620b50f6a (node_modules/.bin), same isolation result as PATH Bun 1.4.4 (map-merged.md Evidence)

## Changed files

- `.claude/hooks/tests/verify-aliases.test.ts`: `bunTestInvocations` reports `isolated` per invocation (`--isolate`, or `--parallel[=N]`, never with `--no-isolate`). Two tests: per-invocation classifier cases, and the live-manifest guard (fork 2).
- `package.json`: ` --isolate` inserted after `bun test` in 58 invocations. Every changed line differs from base only by that insertion (checked by stripping ` --isolate` from the diff and comparing). Paths, timeouts, wrappers, chains and worker counts unchanged (fork 1).

## Proof

| Proof | Commit | Result | Log |
|---|---|---|---|
| Guard on base manifest | 23e9377a6 | classifier pass, live guard fail (58 scripts) | direct/check-guard-red-1793112968215-2796018.log |
| Guard after fix | d2664bafe | 28 pass, 0 fail | direct/check-guard-green-1793112998308-2799023.log |
| Deliberate break (`isolated: true` always) | d2664bafe + uncommitted break, reverted | classifier fail | direct/check-guard-break-1793112998432-2799228.log |
| `bun run test:emdash-conversion` (isolated) | d2664bafe | pending | pending |
| `akrogon verify` | d2664bafe | pending | pending |

## Limits

- Within-file leaks remain (`launch-sequence.test.ts` later tests in the same file). Off route.
- Raw `bun test <dir>` typed outside package scripts is not isolated. akrogon destination (Tamdoma/akrogon#120 covers the stall side). So the 2026-09-26 lesson stays active: its mechanism is stopped for package scripts only, not every reachable path.
