# Implementation report: first-paint-parallel-pairs

Base `0977bcd96ba7f169a6514377834a76e9af3b7c81` (origin/main at implement). Head `f779f2f75e`. Delegated run: wave 1 held U1 + U2, two workers in parallel.

## Commits

- `f09366d1c2` test commit (plan.synthesis): `run.js` cases + registry assertion (Test-Change), `gate-timeout-failure.test.ts`, `scale-run.mjs`.
- `1b5a536057` U1 worker commit `7892e8097e785775dd15874408468319bace577f` cherry-picked: `PARALLEL_PAIRS = 4`, `checkPair(route, vp)` hoisted from the serial body (`break` → `return`), `pairs`/`worker`/`Promise.all` pool inside the existing `try/finally`; `verification-gates.json` `timeout_ms` 110000 → 600000 with a description naming the Bash foreground maximum and ~1.3 s per route at 4 pairs. Excluded per D2: `openRouteVerdicts`, `toRun`, `relFor`, `failedRoutes`, `verdicts.pass/save` (first-paint-reuse), font holds (already on head), re-copy hint kept.
- `f779f2f75e` U2 worker commit `e79fc1e0fb00892eb32996d94c1f0c9a9d5c3cbc` cherry-picked: `executeVerificationGates` failure branch appends `\nGate "<id>" killed at its timeout_ms of <timeout>` when `result.error.code === 'ETIMEDOUT'`; `NodeJS.ErrnoException` narrowing, no types loosened.

Refreshes: pre-implement and post-land refreshes both no-ops (branch already on `origin/main` `0977bcd96b`).

## Criterion proofs

- C1 (195 routes inside the gate's time limit): `bun .claude/skills/dev-build-astro/test/hero-first-paint/scale-run.mjs` on `f779f2f75e` — `check c1-scale-green: 0`. Result: `routes=195 elapsed=256.6s timeout_ms=600000 status=0 passA-traces=390` + `first-paint: ok (195 routes x 2 viewports)`. Wall time 4m17s. Log: `implementation/check-c1-scale-green-1795216675956-2493570.log`. Prior red on the serial head: `check c1-scale-red: 1` (ETIMEDOUT at 110.3s, 66/390 traces).
- C2 (pooled = serial findings and exit): `bun run test:sb-hero-first-paint` on `1b5a536057` — `check u1-pick-suite: 0`, all cases pass including `simultaneous-findings` (8 hidden lines, exact set) and `sentinel-stops-pairs` (sentinel emitted, ≤40/80 pairs measured). Worker pre-pick run: `check u1-suite: 0`. Wall time ≈ 3 min per run. Logs: `implementation/check-u1-pick-suite-1795216408538-2468479.log`, `implementation/check-u1-suite-1795216331520-2438227.log`.
- C3 (timeout kill names gate and timeout): `bun test --isolate ./.claude/hooks/tests/gate-timeout-failure.test.ts` on `f779f2f75e` — `check u2-pick-hook: 0` (2 pass). Worker run: `check u2-hook: 0`; typecheck `check u2-typecheck: 0`. Log: `implementation/check-u2-pick-hook-1795216416730-2492775.log`.
- `checks` (cheap): `akrogon verify` on `f779f2f75e` — `verify leaf f779f2f75e848c38710aeba07ecf287f261981ce: green`.

## Worker returns

- U1 (Merry): commit returned, suite green, no limitations, nothing unverified.
- U2 (Legolas): commit returned, hook test + typecheck green, no limitations, nothing unverified.
- Both worktrees removed; no mismatches, no grants consumed (no paid launches — count lines not applicable).

## check.fix 2026-11-21 (handed to A: F3, F4)

Prior reviewed base/head: `0977bcd96ba7f169a6514377834a76e9af3b7c81` / `f779f2f75e`. Handed-off base/head after B's check.repair and the mid-pass refresh: `1102819a59d74e401c739cbada46c440d558417b` / `5a83e7480b` (main moved during the opening refresh; prior commits re-hashed `f09366d1c`→`0802d2aab2`, `1b5a536057`→`aae7554923`, `f779f2f75e`→`eb81cfb3bd`). Current head `88f6e4bfe7`.

- F3 (C1 proof-command correction): old command spawned `scale-run.mjs`, which hardcoded the gate script and argv with a temp-root cwd — a registry entry pointing at a missing script would still report PASS. New command (same runner, same generated dist): `bun .claude/skills/dev-build-astro/test/hero-first-paint/scale-run.mjs`, which now reads the first-paint entry's `script`, resolves its `args` placeholders (`${project_path}` → generated project, `${dist_root}` → its dist; any other placeholder refuses like `resolveGateArg`), reads `timeout_ms`, and spawns from the repo root as `executeVerificationGates` does. Reason: C1 names the invocation the executor makes. Equivalence guard: the same gate and all 195×2 cases still run (390/390 pass-A traces, same ok line), and a deliberate break still fails — `check c3fix-scale-broken: 1` (`gate script not found` on a temporarily renamed registry script, reverted). Green: `check c3fix-scale-green: 0` on `88f6e4bfe7` — 213.3 s, status 0, `first-paint: ok`. Logs: `implementation/check-c3fix-scale-broken-1795217799163-3505165.log`, `implementation/check-c3fix-scale-green-1795218029593-3511041.log`.
- F4 (C3 case): the killed-gate fixture now writes `GATE_TIMEOUT_STDERR` to stderr and the case asserts it. Red before commit via a temp product edit dropping stderr: `check c3fix-stderr-red: 1`; green on revert: `check c3fix-stderr-green: 0`. No product change — the branch already captures both streams. Logs: `implementation/check-c3fix-stderr-red-1795217808665-3508115.log`, `implementation/check-c3fix-stderr-green-1795217811248-3508951.log`.
- Commit `88f6e4bfe7` (Test-Change trailers on both recorded test paths). B's repairs: `d2cfea8549`/`7a5cee221f` (F1 serial publication order), `e986513a8c`/`5a83e7480b` (F2 sentinel publication gap). C2 proof kept from B's `check b-f2-green: 0` (suite green on `544e0c1b`, inputs unchanged by this pass). `akrogon verify` green on `88f6e4bfe7`.

## check.fix 2026-11-21 (F5, after B's solo merge rebase)

- F5 (test expectation correction): `scale-run.mjs` expected `first-paint: ok (N routes x 2 viewports)`; main's `first-paint-reuse` shipped `ok (N routes x 2 viewports; ran N, reused M)` on the merge-rebased head `1dd09fcceb` (rebase target `a1021dd60b`, rejected head `1dd09fcceb`, per `review-B.md` attempt `0b4f4a40`). Reproducing command `bun .claude/skills/dev-build-astro/test/hero-first-paint/scale-run.mjs` was red on the rejected head (`check b-merge-c1: 1`, B's run, real output `first-paint: ok (195 routes x 2 viewports; ran 195, reused 0)`). Corrected to the cold-run summary with `Test-Change` trailer citing that output; commit `1828f08fc3`. Rerun green: `check f5-scale-rerun: 0` on `1828f08fc3` — 266.3 s, status 0, 390/390 traces. Log: `implementation/check-f5-scale-rerun-1795228293951-251641.log`.
- `akrogon verify` green on `1828f08fc3`. Proofs for unchanged inputs stand (C2 suite green on `544e0c1b`→`f5007e42` lineage, hook test green under `c3fix-stderr-green`).

## Known limitations

- A cold site above ~460–520 routes can still time out at 600000 ms (design stated limit; D prefers per-route saves, recorded only).
- Finding print order may differ under the pool; findings are a set contract (D5), no reader parses order.
- `sentinel-stops-pairs` bound (≤40/80) is slack by design — claims race sentinel detection while it loads.

## Docs

`post-build-gate.md` states no timeout value and describes checks unchanged by pooling — no doc edits needed (plan checklist: no doc affected).
