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
| `bun run test:emdash-conversion` (isolated) | d2664bafe | 588 pass, 6 fail, 55 files, wall 1488s (before: never finished in 3600s) | direct/check-emdash-conversion-1793114495086-2799956.log |
| The 6 red files alone on base code (root checkout, no `.claude`/package.json diff from aac40283d) | aac40283d tree | same 6 fail, 35 pass | direct/check-emdash-red-files-base-1793114606591-3317289.log |
| `bun run test:emdash-fleet` (isolated, outside framework:verify) | d2664bafe | 294 pass, 0 fail, wall 7s | direct/check-emdash-fleet-1793113163649-2931287.log |
| `akrogon verify` (checks + merge_checks, full framework:verify) | d2664bafe | green, wall 1282s | direct/check-verify-1793114287534-2800158.log |

## Limits

- Within-file leaks remain (`launch-sequence.test.ts` later tests in the same file). Off route.
- Raw `bun test <dir>` typed outside package scripts is not isolated. akrogon destination (Tamdoma/akrogon#120 covers the stall side). So the 2026-09-26 lesson stays active: its mechanism is stopped for package scripts only, not every reachable path.

## Red emdash files (no cause in this diff)

The diff touches no emdash product or test file. The same 6 tests fail when their files run alone on base code, so they are pre-existing defects, not isolation effects (fork 3, R3):

- `build-seed.test.ts` happy path: media-plan has 2 images, test expects 1.
- `content-fix-flow`, `content-update-lock`, `content-update`, `import` (unnamed setup): fixture `write-profile` call lacks the now-required `--composition-maps`.
- `route-cli.test.ts` launch: workers.dev liveness stub returns 404 (`LIVENESS_HTTP_ERROR`).

Before this fix the contaminated shared run hit the 180s poll on every leaked fetch and never finished, so these were invisible. They belong to their own intake, not this destination.

Changed scripts outside framework:verify: emdash-conversion (covers the emdash-launch, emdash-upgrade, emdash-offer-join and emdash-content-fixes file subsets) and emdash-fleet ran above. The rest are single-file, where `--isolate` changes nothing.
