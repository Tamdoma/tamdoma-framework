# Design: spawn-deadlines

## Binding decisions, verbatim
Source chart: issues/chart/merge-gate (CHART.md). Each fork's Taken section follows verbatim.

Exclusions: only load-flakes Taken 2 and 5 belong here. No global timeout raise, no retries, no file-level deadline text check.

### Fork: load-flakes (issues/chart/merge-gate/forks/load-flakes.md)

#### Taken
2026-10-10, operator: "1a - but only where the server isn't needed. | 2a | 3a | 4a | 5a"

0. Agreed first step: the audit runner (run-fixtures.ts:3290,3770) prints message and stack per failed fixture, keeps cleanup in finally and keeps collecting every failure. Shared browser state (audit-core.ts:1041-1047) stays unproven until those errors show a path. No runner conversion.
1. 1a, scoped by the operator: for `{ distDir }` captures, requests to the local site origin are answered from disk inside the Playwright route handler, using the existing route mapping with its traversal guard (unchanged-output.ts:127), MIME table, sha256 and 200/404 status. The local http server and route.fetch stay wherever the server is needed: `{ baseUrl }` captures (the only path with redirects) and any request leaving the local origin. Proof on one dist: digests, missing routes, external requests, document status and the protected-route refusal match the server path. 9a2eaadc1 stays for the remaining server path.
2. 2a: `bun test --timeout <ms>` sized from measured valid runs on hooks:selftest (package.json:8), test:cf-workers-deploy (:48) and test:render-satellite (:194); it is a floor that per-test `{ timeout }` overrides (bunfig `[test] timeout` is not honored). Audit fixtures (:30, plain `bun`) get no flag. deploy-core.test.ts:1342 gets a per-test deadline covering both dry-runs (:1352, :1369). The 47 apply-change-routes timeouts are re-run on the pinned Bun with child start and exit recorded before any change to those tests.
3. 3a: blepsis `open` returns the full target id and target commands accept a full id without pages.json, refreshing from the browser. Missing-cache refusal stays for prefix use. page-measure.mjs:382-387 uses the full id and logs runtime dir and teardown. verify-script-execution.js:351 keeps working; its stub (fixtures/script-execution-gate/bin/blepsis.mjs:95) prints a full-format id if any caller checks format. Lands in the blepsis repo first; the framework pins that blepsis commit.
4. 4a: a package script at the start of framework:verify reads its own `Bun.revision` (40 hex) and requires it to start with the hash suffix of node_modules/bun/package.json version; package.json:242 must equal that installed version with the `+<hash>` suffix removed. Mismatch stops with a named error. Tests: the current install passes, a different hash or version fails. Root `bun install` done 2026-10-10 by A.
5. 5a: a repair is proven by either (a) the failure reproduced, then passing, or (b) the failing code path removed (path:line) plus a test showing the replacement gives the same results. Both end with one full parallel framework:verify recording Bun revision and /proc/loadavg plus /proc/pressure totals.
Foreclosed: retries, capacity limits, a global timeout raise, a file-level deadline text check.
6. Placement set by selector-lock 1a, 2026-10-10: the 4a Bun assert is the first step of framework:verify:cheap.
7. 3a blepsis part landed directly by A, 2026-10-10, operator "Is blepsis a small change? If yes, do it there directly": blepsis 8f3ec8e (main, not pushed). open_tab prints the full 32-hex targetId; a full ID resolves against the live browser and refreshes pages.json; prefixes keep the cached lookup and "No page list cached" refusal (cdp-core.mjs resolveFullTargetId, resolveCachedPrefix). Also CDP.send clears its 15 s timer on response: open_tab took 15.1 s per call before, 0.8 s for the whole new test after. Proof: tests/integration/full-target-id.test.mjs fails on the old code (8-char id) and passes on the new; unit 295/295, integration 42/42, typecheck clean. Framework resolves `blepsis` from PATH to /home/ivan/Work/infra/blepsis/blepsis (page-measure.mjs:6), so there is no pin file; the framework leaf records 8f3ec8e as the minimum blepsis commit. Remaining framework work in 3a: page-measure uses the full id and logs runtime dir and teardown; verify-script-execution stub check.

## Proofs

- 2026-10-10, blepsis full-id resolution without pages.json (handoff review B R4). Command: headless Chrome (`--headless=new --remote-debugging-port=0`, throwaway `--user-data-dir` and HOME under /tmp), then the PATH executable `blepsis` (/home/ivan/Work/infra/blepsis/blepsis, commit 8f3ec8e) with throwaway BLEPSIS_RUNTIME_DIR: `blepsis --port <p> open_tab about:blank`, `rm pages.json`, `blepsis --port <p> eval <full id> '1 + 1'`, `blepsis stop <id>`. Identity: local user ivan, the same PATH resolution page-measure.mjs:6 uses. Version: blepsis 8f3ec8e, Google Chrome 154.0.8037.57. Result: open_tab printed the 32-hex id EDF50B5086F04AD2A660E44D37A0F7E4, eval returned 2 with pages.json absent, pages.json was refreshed, stop exited 0. Cleanup: Chrome killed, temp dir removed, no process left on the profile dir. Limits: does not prove page-measure's own caller code, isolated runtime dirs under parallel load, or the original "No page list cached" race.

### Carried locks (verify-speed, issues/chart/verify-speed/forks/verify-shape.md)
- Round 3 1a: no dependency map or selector at merge; every merge runs the full verify.
- Round 3: every failure shown, non-zero exit, root-state guard kept.
- Round 4 2a: per-run time recorded with no ceiling.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: no auth, secrets, backend mutations or outside calls are involved. Each done-criterion is proven by the cheapest test at the real boundary (package script exit codes, CLI runs with fixture scripts). A bug fix shows its test red before and green after; new behavior shows one deliberate break turning its test red. Load-flakes 5a governs flake repairs: either the failure reproduced then passing, or the failing path removed (path:line) plus a test showing the replacement gives the same results; both end with one full parallel framework:verify recording Bun revision and /proc/loadavg plus /proc/pressure totals, recorded in the implementation report as evidence, not as a done-criterion.

## Leaf architecture
Owned: package.json test scripts at :8, :48, :194; dev-cf-workers-deploy/test/deploy-core.test.ts deadline; the apply-change-routes test files only if the rediagnosis shows a cause. A production defect the rediagnosis proves may be fixed in-branch under the slow-run rule (no lock, feature or acceptance change, fail-first test in the owning code); otherwise the leaf records it and stops that part. (B) Audit fixtures (:30, plain bun) get no flag. Proof per 5a: reproduction then pass, or removed path plus equivalence. Not owned: other suites' timeouts.
