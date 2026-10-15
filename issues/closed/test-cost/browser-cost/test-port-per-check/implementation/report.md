# Implementation report: test-port-per-check

## Refresh

- Rebased `test-port-per-check` onto `origin/main` e4a0ce854 (prior base 7bb07e957, prior head 3380f4e54 → f199d9a71); `AKROGON_BASE` now `e4a0ce85414b1ff966860d174b7196e634d655ab`.

## Changed files and reasons (branch commits)

- `f199d9a71` planned tests committed red-first at plan.synthesis (`port-contract.test.ts`, `port-parallel.test.ts` under `.claude/hooks/tests/` at the time).
- `c9bada080` (worker u1) `test/motion-probe/{serve.mjs,fixture-server.mjs,playwright.config.ts,motion-probe.spec.ts}` — serve binds PORT ?? 0 and prints real bound port, exits 1 naming port on bind error, exits on stdin EOF (fstat pipe check); worker fixture spawns serve, polls `/` until <500, overrides `baseURL`; webServer and fixed 8177 removed. `run.js` verified untouched.
- `31384256e` (worker u2) same shape for the formspark fixture + new `package.json` (`type: module`, pins @playwright/test for ad-hoc consumer copies) + spec derives expected origins from `baseURL` fixture param.
- `69fcea3af` (worker u3) four astro configs: `baseURL` = required `<X>_BASE_URL` env, throws naming the var when absent; fallbacks 4333-4336 gone.
- `a263046f0` A fix: motion-probe `fixture-server.mjs` pipes child stdout through (the planned test asserts the bound-port log line, which the fixture otherwise swallowed); `port-contract.test.ts` reads child stdout incrementally (was waiting on EOF) and drops a fetch that raced the stdin-EOF guard.
- `79505576d` A: moved `port-parallel.test.ts` to `.claude/skills/test-audit-design-impeccable/test/` + new `test:port-parallel` script on `framework:verify:core`, spawn env scrubs `JEST_WORKER_ID`/`BUN_TEST_WORKER_ID`. Causes: `playback-lane.test.ts` bans browser-launcher imports in `hooks/tests`; spawned Playwright refuses runner worker envs under `bun test --isolate --parallel`.
- `94e335f90` A: formspark `serve.mjs` stdin-EOF guard switched to the motion-probe twin's fstat form (isTTY form exits instantly on `/dev/null` stdin).

## Proof results

| Command | Commit | Result |
|---|---|---|
| `bun test ./.claude/hooks/tests/port-contract.test.ts` | a263046f0+ | 10/10 pass — two serve.mjs bind distinct ports; busy PORT exits naming it; four configs throw naming the missing `*_BASE_URL`, exported baseURL has no fixed port. |
| `bun run test:port-parallel` | 79505576d | 2/2 pass in 63.57s — two concurrent `run.js` and two concurrent formspark playwright runs all exit 0 on distinct bound ports. Wall 1m04s. |
| `akrogon run-check --name selftest` | 1ed0321cd | pass — 3754/3754 tests in 109.28s. |
| `akrogon run-check --name cheap` | c2df26ca9 | pass — all lanes Done, exit 0. |
| `akrogon run-check --name test_changed` | c2df26ca9 | pass — including `test:port-parallel` 2/2 (motion-probe concurrent 46.9s, formspark concurrent 1.2s, distinct ports). |

Late commits beyond the report's first draft: `1ed0321cd` moved `port-parallel.test.ts` to `kit/scripts/lib/` (verify-aliases demands each core script's files sit under exactly one script; `test:audit-design-impeccable`'s `test/` glob double-reached it) and added it to `heavyLanes` (verify-aliases lane-union expectation); `c2df26ca9` regenerated `test-changed-paths.json` for the two new map keys. First selftest run after the memory gate opened also caught the double-reach failure; fixed by the move.

## Worker returns

- u1 `6f504eba`: motion-probe unit; self-verified serve/probe spec; flagged that its fstat stdin-guard beats the brief's isTTY snippet (adopted, see Implementation notes).
- u2 `224aebb0`: formspark unit; 3/3 spec pass on allocated port 38373 in a copied fixture dir.
- u3 `eb6e0225`: astro configs; 8/8 config-load checks pass.

## Incidents

- The `*-u{1,2,3}` worktrees were wiped twice mid-wave by a host cleanup (dirs recreated empty, deregistered). Recreated by A; u1/u2 completed after recreate, u3 completed between wipes. Recorded for the operator; no leaf code affected.
- A orphaned-chromium sweep (45 trees parented to systemd, ~14 GiB) was done on the host to relieve the memory gate; the orphan profile matched the design's recorded page-measure leak. Still over the 48 GiB gate from live runs.

## Known limitations / unverified criteria

- `run.js` unchanged by design; criterion-2 "no probe and release" is proven by implementation (no port probing exists anywhere — the kernel allocates at listen(0)) and by the passing parallel test.
