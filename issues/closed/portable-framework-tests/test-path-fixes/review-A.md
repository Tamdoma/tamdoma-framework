# Review A: test-path-fixes

Base `379f1cc9a5` (origin/main), reviewed head `74f3572e33`. 4 files, +119/−17, all test surfaces. Judge: slot A (initial blind review).

## Verification evidence cited

- `akrogon verify` on `74f3572e33`: green (`verify leaf …: green`).
- C1: `bun run test:satellite-network-plan` in the materialized clone (`/tmp/akrogon leaf-spaced` at `74f3572e33`): 276 pass / 0 fail — `implementation/impl-c1-green-spaced.log`.
- C1 exclusion case: `check plan-c1-green: 0`; red form `check plan-c1-red: 1`.
- C2 spaced: pass 9.86s — `implementation/impl-c2-green-spaced.log`; red form `implementation/plan-c2-red-spaced.log`; unspaced `check plan-c2-green-unspaced: 0`.
- C3/C4: `check impl-c34: 0` (2 pass); regression `check impl-shutdown: 0`; red forms `plan-c3-red`, `plan-c4-red`.

## Judgment per criterion

- **C1** `git grep … -- :!issues` shared by the live-tree test and the scratch-repo case. Live-tree green proven in a clone where `issues/` materializes (43 retired-path hits, all under `issues/`); the scratch case proves both directions of the exclusion without mutating the live checkout. In the leaf worktree the live test is uninformative (sparse `!/issues/`), which is exactly why the scratch case exists — recorded in plan.md D5. Correct scope.
- **C2** `/lighthouse=(.+)$/m` + `\r` trim + `not.toMatch(/\r$/)` + `fs.existsSync`. Red at spaced path, green at spaced and unspaced. The gate script is untouched (design locked). The `.+` capture cannot over-run `lighthouse=`: the token is the last on its printed line (`verify-lighthouse-floor.js:198`, sole writer). The `\r` path is unexercised on Linux — traced and recorded; `existsSync` is the real guard.
- **C3** Decoy bun prepended to PATH with the `split[0]` guard, decoy wrangler via `extraDirs`; both marker-absent assertions. On the unfixed head the decoy bun was actually invoked (`WRANGLER_VERSION_MISMATCH` exit 42 at `--version`), so the green is meaningful. The stub's calls log proves the project-local wrapper ran `--version` then `deploy`.
- **C4** All six enumerated wrapper sites route through one exported `wranglerShimInvocation` (quoted `process.execPath` + shim, sh and cmd tails); static test asserts tails, prefix lines, no bare `bun "`, and a source scan for `bun\s+["'`]\$\{` plus builder presence. `plantDecoy` signature change has the single caller updated; marker rename consistent.

## Doc check

Diff touches no AREA.md, SKILL.md, or docs page; no documented behavior changed (all edits are inside test files and fixtures). One line: no doc claims exist for these test internals.

## Findings

No Fixes.

### Nits

- **N1** `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts:336` writes `wrangler.cmd` with a bare `bun ` invocation, not via `wranglerShimInvocation`. Deferred: it is outside criterion 4's enumerated generators (`createFixture`, `createShutdownFixture`, `writeWranglerWrapper`, sh and cmd), the `.cmd` form is never executed in this repo's checks (the spawned file on Linux is `wrangler`, which renders from `WRANGLER_STUB` and does invoke the shim through its own path), and converting it needs the builder's signature moved or duplicated for a file that does not use `_helpers/site-fixture.ts`. Promotes to a Fix if a Windows runner is added to `checks` or the criterion's enumeration is widened; the defect class (PATH-dependent bun) would then be reachable.
- **N2** The C3 test pins `/usr/bin` first-after-decoy via `pathWithoutWrangler`; on a host where node (not bun) lives nowhere near `/usr/bin` the ordering is still decoy-first, so no concern today. Recorded only because the test's `Bun.which("node")` fallback could mask a mise-less host's PATH drift; promotes with a host where `Bun.which("node")` returns null.

## Verdict: nits

Last operation recorded below.
