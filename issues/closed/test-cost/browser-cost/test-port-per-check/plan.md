# Plan: test-port-per-check

Debate off (`debate: "no"`); synthesized directly from brief + design + live surfaces.

## Decisions

- **D1 — kill `webServer`, spawn the fixture server from a worker fixture.** Playwright `webServer` has no "bind 0" mode (its own `port` mechanism probes and releases, which criterion 2 forbids). In `motion-probe` and `formspark`, `playwright.config.ts` drops `webServer`; a new per-fixture `fixture-server.mjs` spawns `node serve.mjs`, reads the bound origin off the server's stdout line, waits readiness, and `playwright.config.ts`/`serve.mjs` publish that origin into `baseURL` via `test.extend({ workerServer: [worker scope], baseURL: test-scope })` — spec files import `test`/`expect` from `./fixture-server.mjs` (re-export), not from `@playwright/test`. Fixture teardown kills the child; `serve.mjs` also exits on stdin EOF so a killed run leaves no server.
- **D2 — `serve.mjs` binds `process.env.PORT ?? 0`, prints the real bound port, and a busy requested port exits non-zero naming the port.** `server.listen(PORT)` where PORT is `Number(process.env.PORT)` when set else `0`; listen log line uses `server.address().port`; an `error` handler prints the port + error and `process.exit(1)` (covers "never attaches to another run's server"). One helper per fixture dir (deliberate duplicate: AREA.md requires the formspark fixture self-contained; a `_shared` import would survive nothing outside this repo).
- **D3 — the four Astro configs lose their fallback: `baseURL` throws naming the missing env var.** `process.env.MPA_BASE_URL` (etc.) `?? throw new Error('MPA_BASE_URL is required: no allocated URL')`. Runners already serve on `listen(0)` and export the var (mpa-navigation/run.js:190-197, lead-trigger serveSpec, action-activation/run.js:90-98, hero-small-h1/run.js:95-103) — no runner change.
- **D4 — contract proofs live in `.claude/hooks/tests/` under `hooks:selftest`; the parallel-run proof is its own `framework:verify:core` member.** `playback-lane.test.ts` bans any `hooks/tests` file importing `@playwright/test`/browser launchers, and `bun test --isolate` exports `JEST_WORKER_ID` which Playwright refuses — so the parallel proof lives at `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/port-parallel.test.ts` (kit/scripts/lib so `test:audit-design-impeccable`'s `test/` glob does not double-reach it; verify-aliases demands one owner per file) behind a new `test:port-parallel` script added once to `framework:verify:core` and to `heavyLanes` in `verify-aliases.test.ts` (auto-ownership `.claude/skills/test-audit-design-impeccable/`), scrubbing runner envs before spawning product commands. `test:changed` has no coverage for the formspark fixture dir (unaccounted paths select all leaves); contract tests stay in `port-contract.test.ts`.

## Read-first paths

- `.claude/skills/test-audit-design-impeccable/test/motion-probe/{serve.mjs,playwright.config.ts,motion-probe.spec.ts,run.js,package.json}`
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/{serve.mjs,playwright.config.ts,formspark.spec.ts,static-*.html}`
- `.claude/skills/dev-build-astro/test/{mpa-navigation,lead-trigger,action-activation,hero-small-h1}/{playwright.config.ts,run.js}`
- `.claude/skills/_shared/libraries/fixture-install/index.mjs`, `.claude/skills/_shared/libraries/static-http.mjs`
- `.claude/workflow/scripts/{run-test-changed.ts,test-changed-ownership.json,test-changed-paths.json}`

## Interfaces

- `serve.mjs` (each fixture): env `PORT` optional; prints `…listening on http://127.0.0.1:<port>`; exits 1 naming the port on bind error; exits on stdin EOF.
- `fixture-server.mjs` (each fixture): `startFixtureServer(servePath)` → `{ origin, close() }`; `export const test` (extended) + `export { expect }`.
- Playwright: worker fixture `fixtureServer` (auto) → test-scope `baseURL` override.

## Checklist (waves)

### Wave 1

- **W1-U1 motion-probe port allocation.** Owns `.claude/skills/test-audit-design-impeccable/test/motion-probe/{serve.mjs,playwright.config.ts,fixture-server.mjs}` + spec import line in `motion-probe.spec.ts`. `run.js` inspected — expected unchanged (it only spawns `bunx playwright test`). Criteria 1, 2. Shared resource: none. Prerequisite for W2-U1's red-check.
- **W1-U2 formspark port allocation.** Owns `.claude/skills/_shared/subroutines/validation/fixtures/formspark/{serve.mjs,playwright.config.ts,fixture-server.mjs}` + `formspark.spec.ts` (import + `page_url`/`landing_url` expectations derive from injected `baseURL`). Criteria 1, 2. Shared resource: none.
- **W1-U3 Astro configs.** Owns the four `playwright.config.ts` under `dev-build-astro/test/`. Criterion 3.

### Wave 2

- **W2-U1 nothing to code — planned tests flip green.** `.claude/hooks/tests/{port-parallel.test.ts,port-contract.test.ts}` are committed red-first in plan.synthesis; implementation waves only land product code.

### Docs

- `.claude/skills/AREA.md` line 29 (formspark "run ad-hoc via `npx playwright test`") — still accurate; no doc change.

## Done-criterion → proof map

| # | Criterion | Proof command (runner exists at AKROGON_BASE) | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Two concurrent runs each pass on their own port | `bun run test:port-parallel` (`bun test --isolate --timeout=600000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/port-parallel.test.ts`) — spawns 2× `bun run test:motion-probe` and 2× `bunx playwright test` (formspark, distinct `--output`), asserts all exit 0 and the two serve.mjs port pairs differ | fixed-port collision, shared server | minutes | any change to serve.mjs, fixture-server, configs, run.js |
| 2a | Serve binds 0, publishes bound origin, no probe/release | same file + `bun test .claude/hooks/tests/port-contract.test.ts` case "two serve.mjs without PORT coexist" | fixed default port, probe-and-release | seconds | serve.mjs / fixture-server change |
| 2b | Explicit requested occupied port fails naming it, no foreign attach | `port-contract.test.ts` case "PORT=<busy> exits non-zero naming port" | silent EADDRINUSE, reuseExistingServer attach | seconds | serve.mjs change |
| 3 | Four Astro configs keep no fixed fallback, fail naming the missing allocated URL | `port-contract.test.ts` case "config import without *_BASE_URL throws naming var; with var, baseURL has no fixed 43xx" | fallback port return, silent env default | seconds | any of the four configs |
| 4 | `test_changed` and `cheap` pass | `akrogon` checks (`bun run test:changed`, `bun run framework:verify:cheap`) | regressions in leaf selection/typecheck/lint | minutes | every product edit |

Boundary (per design): `flaky-test-fixes` owns page-measure/review-variants/output-path files; this leaf does not touch them. No env vars, no credentials, no grants needed.

Slow-run note: criterion-1 proof is the leaf's heaviest test (two real motion-probe runs ≈ several minutes); restart boundary is the single `bun test` invocation — no partial state.

## Intended-red evidence (recorded 2026-10-13, before product code)

- `bun test ./.claude/hooks/tests/port-contract.test.ts`: 5 pass / 5 fail — each of the four astro configs imports fine without its `*_BASE_URL` (keeps the 4333-4336 fallback), and "two serve.mjs without PORT" fails because the second serve has nothing to log (EADDRINUSE on the shared default).
- `bun test ./.claude/hooks/tests/port-parallel.test.ts -t motion-probe`: fail in 48s — second run dies `[WebServer] Error: listen EADDRINUSE 127.0.0.1:8177`, `run.js` exits 1 (the brief's original collision).
- `bun test ./.claude/hooks/tests/port-parallel.test.ts -t formspark`: fail in 1.7s — second run dies `[WebServer] Error: listen EADDRINUSE 127.0.0.1:8123`.

(Recorded when the file lived at `.claude/hooks/tests/`; it moved to `.claude/skills/test-audit-design-impeccable/test/` per D4.)
- Preserved-behavior case (green at plan time, must stay green): `PORT=<busy>` already exits non-zero naming the port.

## Implementation notes (2026-10-13)

- `serve.mjs` exits on stdin EOF (parent-spawned child must not outlive a killed playwright run); refines D1's teardown, no locked decision touched.
- `fixture-server.mjs` polls `GET /` until any HTTP response (status < 500) — readiness from the bound origin itself, never a port probe; refines D1.
- The `baseURL` override is test-scope `{ baseURL: server.origin }` (Playwright options may be overridden via `test.extend`); refines D1's interface.
