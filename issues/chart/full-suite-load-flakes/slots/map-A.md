# Map A: full-suite-load-flakes

Written by A before reading any peer map, 2026-11-19.

## Mechanisms (evidence)

F1 git-delivery cascade (hooks:selftest, .claude/hooks/tests/step-commit.test.ts). Archived log issues/closed/underscore-deliverable-names/evidence.tar.zst → check-verify-1795100649628-1942607.log:11086-11149: `forced git failure` fails in 5 ms at the `finally` restore `renameSync(.git.bak, .git)` with `ENOTEMPTY`. Something recreated `<tmpDir>/.git` during the few ms it was renamed away; the restore then throws, `.git` stays missing and the next four tests (index.lock, duplicate delivery, disabled config, literal pathspecs) fail with `not a git repository`. Not a timeout. The test just before (`batch isolation`) makes two real commits in the same temp repo. A's reading, unproven: git 2.56's detached auto-maintenance (`gc --auto` / `maintenance run --auto --detach`) started by those commits writes into the gitdir path after the rename. The wrong state is created by the test's own fixture (a shared temp repo whose `.git` is moved while a detached git child may still write to it). Fix site: the fixture (temp repo disables auto maintenance, and the negative test proves "no git repo" without moving the shared `.git`). One leaf.

F2 5000 ms default per-test timeout on subprocess-bound tests. Log issues/open/one-mockup-layout/one-mockup-layout/implementation/check-verify-1795104459518-4006723.log:9018-9019: `ingest-spider-findings CLI > criterion 1` 5652 ms, "timed out after 5000ms" (test:technical-page-inventory, no `--timeout`). Same class per intake: site-design-chain `broken fixture package` (test:satellite-network), route-buckets legacy fixture hook (test:emdash-routes), design-prep `design-phase close survives pruned handoffs` (test:homepage-design, also red on main 7556d9d9b), foundation-split `each split check` (hooks:selftest, which already passes --timeout=30000, so that one needs its own log). Each spawns several `bun` children in sequence; their cost scales with load (19-25 on 32 cores). The 5000 ms is bun's built-in default, not a bound anyone chose for these tests. package.json: 65 `bun test` commands carry no `--timeout`, 13 do. bunfig.toml `[test] timeout` is not honored by bun 1.4.4 (A measured: a 300 ms test passed with `timeout = 100`), so a one-line config fix is not available; the bound lives in each command or test.

F3 `startLocalEmDash resolves after listen` (test:emdash-kit). `astro dev --background` exited 1 before listen (.claude/skills/dev-build-astro/kit/emdash/local-dev.ts startLocalEmDash). Port comes from `freePort()` (listen 0, close, reuse), a known release/reuse race under parallel load, but no failure log survives (Explore: 36 of 42 failing merge logs missing). Prior leaf issues/closed/verify-flake-repairs/kit-fixture-dispose touched this file. Mechanism not proven: this is Fog until a log or a reproduction names it.

## Forks

1. F2 fix shape. O1 give every subprocess-bound named test an explicit bound sized from its measured idle duration. O2 give every `bun test` command in package.json without `--timeout` the repo's existing 30000 ms bound (hooks:selftest's value), removing the 5000 ms guess for the class. O3 move work in-process (drops the CLI boundary the tests exist to prove). O4 lower verify parallelism (slower for every merge, does not remove agents' load). A leans O2: removes the class, one rule, no per-test guessing; cost: a real hang now takes 30 s to report instead of 5 s.
2. F1 fixture fix: disable auto maintenance in the temp repo vs separate throwaway repo for the negative test vs both.
3. F3: chart a diagnosable-failure step (error carries the dev.log tail) vs leave out until a log exists vs fix port allocation blind.

## Pitfalls

- Raising timeouts hides real slowness: removed by keeping a bound (30 s) and the timings file, not by deleting bounds.
- A flake "fix" with no red-first proof: removed by forcing the race (for F1, run the commits with auto gc forced on; for F2, run the test under a CPU hog or with a short --timeout to show the class bound is what fails).
- Fixing only the named tests leaves siblings in the same scripts: O2 covers the class.
- `issues/` paths are not leaf-owned; verify-runs history is evidence only.

## Split (5a)

- step-commit-fixture-isolation (F1).
- subprocess-test-bounds (F2, all 5000 ms cases).
- F3 only if the mechanism is named; otherwise Off route with reason.
No dependencies between them.

## External operations

None. All proofs are local test runs; no paid or live call (needs row N6 none holds).
