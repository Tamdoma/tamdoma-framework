# Report: suite-load-floors

Base `5dc02de2ae6314d44e74bc0dbcc3b898762b0a7a`. Committed head `852dc0b3dc7ac59240ace930fdfcecbd1ba12701`.

## Refreshes

- Implement start: base 52fa96c1d -> 5dc02de2a, head 52fa96c1d -> 5dc02de2a (no leaf commits yet). The moved commits touch none of the leaf's files or named test files (`git diff --stat 52fa96c1d 5dc02de2a` over them is empty), so the planning base reds stay valid evidence.
- After the last unit: `origin/main` unchanged, no move.

## Changed files and reasons

- `package.json` (U1, worker commit 2f964379c, lane 6d7424772): `test:technical-page-inventory` gets `--timeout=45000`, and `test:homepage-design` gets `--timeout=70000` after `--isolate` (plan D2, D3).
- `.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts` (U2, worker commit c6785e4ca, lane 852dc0b3d): tests 1-3 run through `chainTest` with limits 35_000, 25_000 and 30_000, each with a measured-duration comment, and `test` is dropped from the import (plan D4). Names, bodies and expectations are unchanged. The commit carries the `Test-Change:` trailer.

Worker briefs: `implementation/brief-1.md`, `implementation/brief-2.md`. Both returns were complete. Worker worktrees `suite-load-floors-u1` and `-u2` are removed.

## Done-criterion proof

Throttle `T` = `systemd-run --user --scope -q -p CPUQuota=15%`, quota 15. Per-case results come from junit (`--reporter=junit --reporter-outfile=<x>`). Logs are under this folder.

### Criterion 1

| Case | Base (52fa96c1d), throttled | Measured throttled | Floor | Head (852dc0b3d), throttled |
|---|---|---|---|---|
| `ingest-spider-findings CLI > criterion 1: each committed bundle ...` | 5.204 s FAIL timed out | 20.702 s | 45000 (slowest case in script 20.702 s) | 22.197 s PASS |
| `criterion 1: plan, site designs, a repair round and a zero-unit prep close ...` | 5.001 s FAIL timed out | 21.098 s | 70000 (slowest case in script 33.994 s) | 21.496 s PASS |
| `an operator redesign overrides pending review or binding repairs ...` | 5.097 s FAIL timed out | 28.304 s | 70000 | 24.497 s PASS |

- Base: `check base-throttled-tpi: 1 check-base-throttled-tpi-1795112789318-761767.log` and `check base-throttled-hd: 1 check-base-throttled-hd-1795113292556-761768.log`.
- Measured: `check measure-throttled-tpi: 0 check-measure-throttled-tpi-1795113390531-956029.log` and `check measure-throttled-hd: 0 check-measure-throttled-hd-1795114115622-956030.log`.
- Head throttled: `akrogon run-check --name head-throttled-tpi -- T bun run test:technical-page-inventory --reporter=junit ...` gave `check head-throttled-tpi: 0 check-head-throttled-tpi-1795114406781-1592229.log`, 108 pass, 0 fail, 68.78 s. `head-throttled-hd` gave `check head-throttled-hd: 0 check-head-throttled-hd-1795115162480-1592230.log`, 245 pass, 0 fail, 824.45 s.
- Head unthrottled: `akrogon run-check --name head-tpi -- bun run test:technical-page-inventory` gave `check head-tpi: 0 check-head-tpi-1795115168824-2082869.log`, 108 pass, 6 s wall. `head-hd -- bun run test:homepage-design` gave `check head-hd: 0 check-head-hd-1795115247348-2086260.log`, 245 pass, 79 s wall.

### Criterion 2

| Case | Base throttled | Measured via chainTest | Limit | Head throttled |
|---|---|---|---|---|
| test 1 `the two stages run in order ...` | 5.096 s FAIL timed out | 17.007 s | 35_000 | 19.205 s PASS |
| test 2 `a broken fixture package halts the chain at chain-per-site-design-check` (named) | 5.210 s FAIL timed out | 12.497 s | 25_000 | 11.206 s PASS |
| test 3 `a missing copied package fails at the real save-check stage` | 5.193 s FAIL timed out | 14.497 s | 30_000 | 11.294 s PASS |

- Base: `check base-throttled-sdc: 1 check-base-throttled-sdc-1795112782659-761769.log`.
- Measured: `check measure-throttled-sdc: 1 check-measure-throttled-sdc-1795113370625-956031.log`.
- Head throttled: `akrogon run-check --name head-throttled-sdc -- T bun test --isolate ./.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts --reporter=junit ...` gave `check head-throttled-sdc: 1 check-head-throttled-sdc-1795114394700-1592231.log`, 3 pass, 1 fail, 56.72 s. The one failure is test 4 (`the site-render stage ...`, 12.097 s `CHAIN_TEST_FAILED ... exit null`). It is out of scope per plan D6, it is red at base the same way, and the criterion judges tests 1-3 only.
- Deliberate break (planning): test 2 at a 3_000 limit was killed by `chainTest` at 3.007 s (`check break-sdc-limit: 1 check-break-sdc-limit-1795114155135-1376013.log`).
- Head unthrottled: `akrogon run-check --name head-satnet -- bun run test:satellite-network` gave `check head-satnet: 0 check-head-satnet-1795115533452-2122608.log`, 209 pass, 0 fail (210 tests), 286 s wall. No zombie stall (plan D5). `chain-timeout.test.ts` passed in this run.

Head throttled runs: 19:52:17-20:06:02 (about 14 min wall, three scopes at once, host load 30 at start).

## Checks

- `akrogon verify` on 852dc0b3d: `verify leaf 852dc0b3dc7ac59240ace930fdfcecbd1ba12701: green`, 25 s wall.

## Known limitations

- The floors hold for a 15% single-scope throttle on this host. A harsher load can still exceed them, which is the trade the operator's rule accepts.
- Site-design-chain test 4 still times out under the throttle at its unchanged 12_000 limit (plan D6, outside this leaf).

## Unverified criteria

None.
