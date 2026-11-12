# Plan: kit-fixture-dispose

Slot A, plan.synthesis, 2026-11-11. Worktree: `/home/ivan/.akrogon/worktrees/framework/kit-fixture-dispose`. Base: `a791482f0230999cb8e8fc7bb5c58f66a4a96173`.

## Read-first

- `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts` — the file this leaf edits.
- `.claude/skills/_shared/libraries/fixture-install/index.mjs` — `createFixtureRoot`, `dispose`, the process-exit registration that does not run under `bun test` (readiness probe B-P2).
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` — `startLocalEmDash`, `stop()`.
- `.claude/skills/dev-build-astro/test/emdash-kit/teardown-timeout.test.ts` — the kept guard; scans only `cache-response.test.ts` and `worker-response.test.ts`, so it is unaffected.
- `package.json` — `test:emdash-kit`: `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/` (member of `framework:verify:rest-a`).
- `node_modules/astro/dist/cli/server.js` (astro 7.3.3) — background-launcher, lockfile and `dev stop` semantics cited in D4/D5.
- `readiness.yaml` proofs — B-P2, B-P3, P6; mechanism already verified on the pinned Bun.

## Interfaces

- `createFixtureRoot(sourceDir, { installs })` → `{ root, fixtureDir, dispose }`. `root` is `mkdtempSync(path.join(os.tmpdir(), basename(sourceDir) + '-'))` under `TMPDIR`; `dispose` is synchronous `fs.rmSync`, safe to call twice; `installs: []` skips `bun install`.
- `startLocalEmDash({ projectPath, port, localId, host? })` → `{ origin, stop() }`; `stop()` runs `bunx astro dev stop` and removes `.emdash/wrangler.local.jsonc`.
- `Bun.spawnSync(["bun", "test", "--isolate", file], { cwd, env })` for child processes.

## Decisions

- **D1 — criterion-1 witness.** New file `.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts` runs inside `test:emdash-kit`. One test generates four child `*.test.mjs` files into a `mkdtemp` scratch and runs each as `bun test --isolate <file>` with `env.TMPDIR` set to a private sub-root. Each child calls the real `createFixtureRoot(SITE_SOURCE, { installs: [] })`, where `SITE_SOURCE` is the sibling `site/` dir (copied without installs):
  - `a` (pass): `try { expect(...) } finally { f.dispose() }` — child exits 0.
  - `b` (body failure): same with `expect(1).toBe(2)` inside `try` — child exits non-zero.
  - `c` (server-start rejection): child sets `process.env.PATH = "/nonexistent"` inside the test before `await import(KIT)` and `startLocalEmDash(...)`; `Bun.spawn(["bunx", ...])` cannot find the binary and rejects, so `startLocalEmDash` rejects on the real spawn-failure path. `expect(...).rejects.toThrow()` catches it; `f.dispose()` in the scaffold's `finally`. Deterministic, no install, and no daemon can leak because nothing ever listens. (First cut stubbed `node_modules/.bin/astro`; dropped after `bunx` resolved `astro` from its global cache `.bun/install/cache/.bunx-1000/` — the package is in the fixture's package.json — and started a real server.) Child exits 0.
  - `d` (deliberate break): same creation and passing assertion, no `dispose` — child exits 0 and the root survives.
  The parent asserts each child's exit code and lists the private tmp dir: `a`, `b`, `c` leave zero `site-*` entries; `d` leaves one, which is the leftover check reporting it.
- **D2 — criterion-2/3 static pins in the same file.** Two tests read `local-dev.test.ts` source:
  1. No `afterAll(` or `afterEach(` call remains; exactly the `fixture()`-allocating tests (count 3) each contain `dispose(` inside `finally`.
  2. Inside each allocating test's `finally`, no `.stop(` appears after `dispose(` — servers stopped before folder removal. Brace-count extraction of `test(` blocks, same family of source pin as `teardown-timeout.test.ts` (see LESSONS 2026-10-21: patterns kept tight).
- **D3 — local-dev.test.ts edits.** Delete the `roots` array, the `afterAll` and its `afterAll` import. `fixture()` returns `createFixtureRoot(SITE_SOURCE, { installs: ["."] })` without pushing to `roots`. Each allocating test wraps its body so `dispose` runs in the test's own `finally` inside the existing 300,000 ms timeout:
  - Test 1 (`resolves after listen…`): `try { for host { … existing try/finally stop … } } finally { root.dispose() }`.
  - Test 2 (`rejects a start that dies before listen`): wrap the whole body after `fixture()` in `try … finally { root.dispose() }` so a start rejection or failed expectation still removes the folder.
  - Test 3 (`already has a server`): `try { … } finally { try { await server.stop() } finally { root.dispose() } }` — `dispose` runs even if `stop()` throws, and the stop error still propagates as the test's failure.
- **D3a — child-file lesson applied in the witness itself:** `dispose` must live inside the test's `finally`, not the file's. A module-scope `finally` disposes before the registered test body runs, and `startLocalEmDash` then recreates `.emdash/` inside the deleted root — observed during planning (empty `site/` left). The witness generates `createFixtureRoot` + `try/finally` inside each child's test body, which is also the shape `local-dev.test.ts` needs in D3.
- **D4 — second start ends the first (design's open question, resolved).** In astro 7.3.3 `dist/cli/server.js` `background()`: an existing lockfile plus `--force` calls `stopExistingServer`, which SIGTERMs then SIGKILLs the lockfile pid and removes the lock. So the second `startLocalEmDash` on the same `projectPath` kills the first daemon inside the awaited launcher, before resolve. Keeping the existing `server` reassignment and one `stop()` in `finally` satisfies criterion 3: the first server is stopped by `--force`, the second by `stop()`. If the second start rejects after killing the first, `server` still holds the first handle and `stop()` is a safe no-op stop (D5) that also removes the config file.
- **D5 — `dev stop` is idempotent.** Same file's `stop()`: no lockfile → logs "No dev server is running." and returns with exit 0. Stopping both servers is harmless; stopping a `--force`-replaced server is harmless.
- **D6 — criterion-4 run shape.** `R=$(mktemp -d)` then `TMPDIR=$R bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts`; afterwards `find $R -name 'site-*'` must list nothing, `find $R -name dev.json` (astro lockfile) lists nothing, and a scan of `/proc/*/cwd` symlinks for deleted `astro.mjs dev` daemons shows none. Command, listing output and process check recorded in `implementation/report.md`. One recorded run; no permanent test (a permanent one would repeat three installs on every verify — design).
- **D7 — no new proof machinery, no new numbers.** Runner is `bun test --isolate`, the configured `test:emdash-kit` form. No hook timeout added; no `merge_checks` beyond the configured `akrogon verify --attempt`.
- **D8 — commit order.** Test file commits first on the leaf branch with a one-line `Test-Change:` trailer citing the added path (LESSONS 2026-10-24: single-line trailers only). Product edit lands in the implement pass.

## Criterion → observation map

| # | Observation proving it | Proof command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | Child `bun test` processes at the real boundary (child process exit); private tmp root listed before and after each child; `a`/`b`/`c` zero `site-*`, `d` one `site-*` reported | `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts` (new test file, committed) | seconds | fixture library or witness file changes |
| 2 | `local-dev.test.ts` source: zero hook registrations, three allocating tests each holding `dispose(` in `finally` | same file, same command | seconds | `local-dev.test.ts` edits |
| 3 | Same source: inside each allocating `finally` every `.stop(` precedes `dispose(`; criterion-4 run corroborates at runtime via lockfile/process scan | same file, same command | seconds | `local-dev.test.ts` edits |
| 4 | Real three-case run under private `TMPDIR`; after process end the root holds no fixture folder and no live daemon/lockfile remains | `TMPDIR=$(mktemp -d …) bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts` — recorded in `implementation/report.md` | minutes (P6 measured ~64 s for the file pair) | any change to `local-dev.test.ts` or the fixture library during this leaf |

### Checked conditions, cases and red evidence

- C1 pass case `a`: condition "folder gone after a passing test process ends". Violation = missing `dispose` → case `d` is the committed break; temporary spec edit `dispose: false` for `a`/`b`/`c` shows the same check red on their paths. Red output recorded below.
- C1 fail case `b`: condition "folder gone after a body failure ends the process". `expect(1).toBe(2)` in `try` is the failure that previously survived only until `afterAll`; strip-dispose run shows the leftover check red.
- C1 rejection case `c`: condition "folder gone after a start rejection". Rejection reaches `finally` because the test catches it via `expect().rejects`; stubbed bin produces the real `startLocalEmDash` rejection path (exit-42 launcher). Strip-dispose run shows red.
- C2 condition "no folder removal runs in a hook": the only hook today is the `afterAll`; static test is naturally red at planning (`afterAll(` present, zero `finally` dispose). Output recorded below.
- C3 condition "servers stopped before folder removed": traced value flow — test 1's `stop()` sits in an inner `finally` inside the `finally` that disposes; test 3's `finally` calls `stop()` then `dispose()`; `--force` stops the first server (D4); test 2 has no server. Static pin is naturally red at planning (no `dispose(` in `finally` yet). Output recorded below.
- Not claimed by the brief and therefore not cased: test timeout and forced kill; the library's `process.on('exit')` path stays as defense-in-depth only.

## File checklist / waves

Single implementation unit — serial-solo per the implement-issue rule (every wave holds one unit):

1. **U1 (this pass, done before `implement`):** add `.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts`; run planned criterion tests through `akrogon run-check`; record red; commit with `Test-Change:` trailer.
2. **U2 (implement pass):** edit `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts` per D3; rerun criterion tests green; run the criterion-4 command per D6 and record output in `implementation/report.md`.

Doc line: no agent or human doc is affected — the `afterAll` pattern appears only in `local-dev.test.ts` (grep over `docs/` and `dev-build-astro/` non-test files is empty), and `teardown-timeout.test.ts` scans only the two kept files.

## Notes for review

- Brief/design agree; the only open question (second start vs first server) resolved by D4 with astro source evidence, not by adding a second `stop()` requirement.
- `installs: ["."]` in `fixture()` stays: `startLocalEmDash` needs `bunx astro` resolvable inside the fixture.
- Not claimed: cleanup after a test timeout or a forced kill (brief).

## Planned-test red record

All runs: `akrogon run-check -- bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts` on the worktree head (bun 1.4.4). Committed expectations: `a`/`b`/`c` → 0 leftovers, `d` → 1.

- `fixture-dispose-natural` (exit 1, check `check-fixture-dispose-natural-1794414642760-1242768.log`): witness test **passes** — children exit 0/1/0/0, `a`/`b`/`c` leave 0 `site-*` folders, `d` leaves 1 and the check reports it. Static pins red: `no fixture folder is removed in a hook` — `afterAll(` present; `servers stop before the fixture folder is removed` — `fixture() test without dispose`. These two reds are the pre-edit state the leaf removes; they turn green only after D3 lands.
- `fixture-dispose-strip` (exit 1, `check-fixture-dispose-strip-1794414649770-1252368.log`): temporary spec edit `dispose: false` on `a`/`b`/`c` → `a-pass: fixture folders left in tmp after child exited: site-pWHLIe`, expected 0. Violation shown red on the pass path; edit discarded.
- `fixture-dispose-strip-b` (exit 1, `check-fixture-dispose-strip-b-1794414661280-1266847.log`): `dispose: false` on `b` only → `b-body-fail: fixture folders left ... site-iicuMo`. Violation shown red on the body-failure path; edit discarded.
- `fixture-dispose-strip-c2` (exit 1, `check-fixture-dispose-strip-c2-*.log`): `dispose: false` on `c` only → `c-start-rejects: fixture folders left ... site-MRmyjV`. Violation shown red on the start-rejection path; edit discarded.
- `fixture-dispose-final` (exit 1, `check-fixture-dispose-final-1794414695012-1311509.log`): restored file re-run — witness pass, two static reds as in `fixture-dispose-natural`. This committed state is the test commit's head.
- `fixture-dispose-strip-c` (earlier attempt): red for the wrong reason — the `c` run string double-declared `f` when the scaffold added its own; fixed by making `c` use the shared scaffold. Recorded so the discarded run is explained.

Criterion 4's proof is the implement-pass run of `TMPDIR=$R bun test --isolate .../local-dev.test.ts` per D6; nothing to show red at planning (it records behavior this leaf creates).

## Implementation notes

- 2026-11-11, check.repair B: F1 puts the third test's initial server acquisition inside its fixture-owning `try/finally` (brief What and criteria 1/2 require cleanup after startup rejection); F2 removes the witness's scratch root after its observations, including on failure (brief What requires no fixture leftovers).

## Implementation notes

- 2026-11-11 (check.fix, F3): the criterion-1 witness children run as plain `bun <script>` processes, not `bun test` — the `no-test-respawn` guard bans literal `test` args to `bun`/`execPath` spawns in `.claude/skills` test files (merge reject `956f6139`), and every concealment spelling is excluded. Each child de-registers the library's `process.on('exit')` dispose on entry to reproduce the `bun test` exit-hook suppression probed in B-P2, so a creating test's own `finally` stays the only remover and the process-exit boundary is still observed. Refines D1's runner choice only; the criteria, deliberate break and leftover check are unchanged.
- 2026-11-11 (check.fix): the F1 first-start-rejection replay (added by B in `4921f7a4`) moves into the child harness as `e-first-start-rejects`, replaying the local-dev block body extracted at runtime; the F2 scratch-cleanup regression is now a source pin (`rmSync(scratch` in the witness's `finally`) since its old self-respawn spawn is banned by the same guard.

- 2026-11-11 (check.fix, F4): the two earlier F3 notes are superseded. The operator's recorded decision (implementation/report.md, "Operator decision on F3") authorizes excluding `fixture-dispose.test.ts` from `no-test-respawn.test.ts` by file ownership and keeping the real `bun test` child witness. The script-children shape was reverted; D1 stands with `bun test --isolate` children as originally written.
