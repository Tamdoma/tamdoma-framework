# Plan: live-port-discovery

Debate off (`debate: 'no'`); synthesized directly from brief.md and design.md.

## Decisions

- **D1 — `getWsUrl` becomes async and probes every existing candidate.** Iterate `devToolsCandidatePaths()` in order; for each path where `existsSync` is true, read the file, parse `port`/`wsPath`, and GET `http://${CDP_HOST||127.0.0.1}:${port}/json/version` with a 1000ms `AbortSignal.timeout`. First candidate that answers returns `ws://${host}:${port}${wsPath}` (URL still built from the file's own lines, so `CDP_HOST` override behavior is unchanged). Non-existent files are skipped silently as today; files that exist but do not answer are recorded as dead candidates.
- **D2 — Extract the probe from `applyPortOverride` into `probeCdpVersion(host, port, timeoutMs)`.** New exported helper performs the fetch, the `res.ok` check, and the JSON parse, throwing `BrowserCoreError` with the same codes and `{host, port, reason}` context `applyPortOverride` produces today (`port_unreachable` retryable on fetch failure/non-2xx, `invalid_version_response` on bad JSON). `applyPortOverride` calls it with 5000ms and keeps its `webSocketDebuggerUrl` validation and port-file write; discovery calls it with 1000ms. No behavior change to `--port`.
- **D3 — A malformed port file is a dead candidate, not a throw.** Unreadable or malformed content records `{path, port: null, reason: 'invalid_port_file'}` and iteration continues. This changes the current `invalid_port_file` throw in `getWsUrl`; the design's "skips dead ones" wins and the reason is preserved in error context. Noted for review.
- **D4 — `ChromeNotFoundError` context gains `dead_candidates`.** Shape: `{path: string, port: number | null, reason: string}[]`, one entry per existing candidate that failed, alongside the existing `searched_paths`. Thrown only when every existing candidate is dead or none exist. JSDoc on the constructor widened accordingly.
- **D5 — Three call sites add `await`.** `await cdp.connect(getWsUrl())` → `await cdp.connect(await getWsUrl())` at cdp-core.mjs:1720 (`runDaemon`), :2278 (`list`), :2291 (`open`). All are already inside async functions; no other caller exists (`browser-core.mjs` and `render.mjs` do not import `getWsUrl`).
- **D6 — Tests isolate candidates via env, not signature changes.** Follow `port-override.test.mjs`: set `BROWSER_CORE_RUNTIME_DIR`, `HOME`, `USERPROFILE`, `CDP_PORT_FILE` to temp dirs, then `await import('../../scripts/cdp-core.mjs?t=<key>')` for a fresh module. `CDP_PORT_FILE` supplies candidate[0] and `<runtimeDir>/DevToolsActivePort` supplies candidate[1]; a closed port is a dead candidate, an `http.createServer` stub answering `/json/version` is a live one. All `getWsUrl()` calls in tests become awaited.

## Read-first

- `.claude/browser-core/scripts/cdp-core.mjs` — `ChromeNotFoundError` :128, `devToolsCandidatePaths` :227, `getWsUrl` :272, `applyPortOverride` :298, call sites :1720/:2278/:2291
- `.claude/browser-core/tests/unit/discovery.test.mjs` — tests being updated
- `.claude/browser-core/tests/unit/port-override.test.mjs` — `saveEnv`/`restoreEnv`/`loadCore`/`startStub` patterns to reuse
- `.claude/browser-core/tests/unit/errors.test.mjs` — `ChromeNotFoundError` context assertions

## Interfaces

- `probeCdpVersion(host: string, port: number, timeoutMs: number) → Promise<unknown>` — parsed `/json/version` body; throws `BrowserCoreError` (`port_unreachable` | `invalid_version_response`).
- `getWsUrl() → Promise<string>` — ws URL of first live candidate; throws `ChromeNotFoundError` with `{searched_paths, dead_candidates}`.
- Dead-candidate entry: `{path: string, port: number | null, reason: string}`.

## Checklist

1. `cdp-core.mjs`: add `probeCdpVersion`; rewrite `getWsUrl` as async per D1/D3/D4; refactor `applyPortOverride` to call `probeCdpVersion(port host, 5000)` per D2; widen `ChromeNotFoundError` JSDoc; add `await` at the three call sites per D5.
2. `tests/unit/discovery.test.mjs`: await every `getWsUrl()` call (sync-throw assertions become `assert.rejects`); replace the malformed-file throw test with a dead-candidate assertion per D3; add the two-candidate test (dead `CDP_PORT_FILE` first, live runtime stub second → resolves to the stub's ws URL) and the all-dead test (`ChromeNotFoundError` whose `dead_candidates` lists each path with its port).
3. `tests/unit/port-override.test.mjs`: await the three synchronous `core.getWsUrl()` assertions.
4. Run verification below.

## Done-criteria mapping

- Criterion 1 (dead first file, live second → resolves second): new test in step 2.
- Criterion 2 (all dead → `ChromeNotFoundError` listing each dead candidate with port): new test in step 2.
- Criterion 3 (runtime/`--port` file probed first): candidate order unchanged — `CDP_PORT_FILE` then `RUNTIME_DIR` then profiles; covered by the updated `port-override.test.mjs` ordering tests and the new two-candidate test.
- Criterion 4 (existing browser-core tests pass): unit suite command below.

## Verification

- `cd .claude/browser-core && node --test --test-concurrency=1 "tests/unit/**/*.test.mjs"` — 0 failures (baseline: 132 pass / 0 fail).
- `bun run hooks:parity && bun run contracts:verify` from repo root (blocking `checks.test`).

## Open limitation

`npm test` in `.claude/browser-core` also runs `tests/integration/**`, which fails at baseline in this worktree: `render-harness.mjs` imports `jpeg-js` and dev dependencies were never installed (`ERR_MODULE_NOT_FOUND`). Unrelated to this leaf; unit suite is the verification surface per the design ("browser-core unit tests").
