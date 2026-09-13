# Implementation brief: live-port-discovery

## 1. Goal

Make `getWsUrl` in `cdp-core.mjs` probe every existing `DevToolsActivePort` candidate and use the first that answers `/json/version`, so a stale port file no longer wins over a live browser. Plan decisions D1–D6 in `issues/open/browser-cdp-setup/live-port-discovery/plan.md` (authoritative checkout).

## 2. Acceptance criteria

1. Two port files where the first points at a closed port and the second at a stub HTTP server answering `/json/version` → `getWsUrl()` resolves to the second file's ws URL.
2. Only dead candidates → `getWsUrl()` rejects with `ChromeNotFoundError` whose `context.dead_candidates` lists each dead candidate `{path, port, reason}` with its port, and `context.searched_paths` is still present.
3. Candidate order unchanged: `CDP_PORT_FILE` first, then `RUNTIME_DIR/DevToolsActivePort`, then profile paths — so the runtime file written by `--port`/`launch` is probed first.
4. A malformed existing port file is a dead candidate (`port: null`, `reason: 'invalid_port_file'`), not a throw.
5. `applyPortOverride` behavior unchanged: same error codes/messages, same 5s timeout, same port-file write.
6. Existing browser-core unit tests pass (updated where signatures changed).

## 3. Read-first

- `issues/open/browser-cdp-setup/live-port-discovery/plan.md` (authoritative checkout) — decisions D1–D6
- `.claude/browser-core/scripts/cdp-core.mjs` — `ChromeNotFoundError` :128, `devToolsCandidatePaths` :227, `getWsUrl` :272, `applyPortOverride` :298, call sites :1720/:2278/:2291
- `.claude/browser-core/tests/unit/discovery.test.mjs` — tests to update
- `.claude/browser-core/tests/unit/port-override.test.mjs` — copy its `saveEnv`/`restoreEnv`/`loadCore`/`startStub`/`VERSION_BODY` pattern
- Skill folder `ponytail.md`

## 4. Change list and needed interfaces

**`.claude/browser-core/scripts/cdp-core.mjs`:**

- New exported `probeCdpVersion(host, port, timeoutMs) → Promise<unknown>`: GET `http://${host}:${port}/json/version` with `AbortSignal.timeout(timeoutMs)`; throws `BrowserCoreError` `port_unreachable` (retryable, `{host, port, reason}`) on fetch failure or non-2xx, `invalid_version_response` on JSON parse failure. Extract verbatim from `applyPortOverride`'s current fetch/ok/json block so messages stay identical.
- `applyPortOverride` calls `probeCdpVersion(host, port, 5000)` then keeps its existing `webSocketDebuggerUrl` validation, `new URL` parse, port-file write, and `CDP_PORT_FILE` set.
- `getWsUrl()` becomes `async`: iterate `devToolsCandidatePaths()`; skip non-existent paths; for each existing file, read/parse lines — malformed → record `{path, port: null, reason: 'invalid_port_file'}` and continue; else `await probeCdpVersion(host, port, 1000)` — success → return `ws://${host}:${lines[0]}${lines[1]}`; failure → record `{path, port: Number(lines[0]), reason: e.code || e.message}` and continue. After the loop throw `ChromeNotFoundError` with `{searched_paths: candidates, dead_candidates: dead}`.
- `ChromeNotFoundError` JSDoc widened to `{ searched_paths: string[], dead_candidates?: {path: string, port: number | null, reason: string}[] }`.
- Add `await` at the three call sites: `await cdp.connect(await getWsUrl())` at :1720, :2278, :2291.

**`.claude/browser-core/tests/unit/discovery.test.mjs`:** await all `getWsUrl()` calls; sync-throw assertions become `await assert.rejects`; the malformed-file test now asserts dead-candidate behavior per criterion 4; add the two new tests per criteria 1–2 using the port-override env-isolation pattern (`BROWSER_CORE_RUNTIME_DIR` + `HOME`/`USERPROFILE` temp dirs, `CDP_PORT_FILE` for candidate[0], `<runtimeDir>/DevToolsActivePort` for candidate[1], `loadCore(<unique key>)` for a fresh module, `startStub` for the live server, an ephemeral-then-closed port for the dead one).

**`.claude/browser-core/tests/unit/port-override.test.mjs`:** await the three synchronous `core.getWsUrl()` assertions.

## 5. Do-not, reasons and exceptions

- Do not change `devToolsCandidatePaths` order or contents — criterion 3 depends on it.
- Do not change `applyPortOverride`'s error codes, messages, timeout, or file-write — criterion 5; the probe extraction must be verbatim.
- Do not use the probe response's `webSocketDebuggerUrl` for the returned ws URL — the ws path comes from the port file's line 2 and `CDP_HOST` override behavior must stay.
- Do not add dependencies, config values, or launch logic — design exclusions.
- Do not write anything under `issues/` in the worktree — artifacts live in the registered checkout only.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These reasons attach to every exclusion above.

## 6. Ordered steps

1. `tests/unit/discovery.test.mjs` + `tests/unit/port-override.test.mjs`: write/update tests first (criteria 1, 2, 4, 6). Run the changed-test command — expect red (new tests fail: sync `getWsUrl` returns a URL string for the dead-first case, no `dead_candidates`).
2. `cdp-core.mjs`: implement per section 4 (criteria 1–5). Run the changed-test command — expect green.
3. Run the full unit suite command — expect 0 failures.

Advisory size: 3 files, under 20 turns.

## 7. Commands

Changed tests (run from `.claude/browser-core/`):

```bash
node --test --test-concurrency=1 tests/unit/discovery.test.mjs tests/unit/port-override.test.mjs
```

Full unit suite (step 3, from `.claude/browser-core/`):

```bash
node --test --test-concurrency=1 "tests/unit/**/*.test.mjs"
```

Configured gate (from worktree root):

```bash
: "1865e8bd3a710f20a6ecdc0a2d3cce3b2ccf5507" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All six criteria verified by the commands above with pasted results. Known limitation already recorded in plan: `tests/integration/**` fails at baseline (`jpeg-js` not installed in this worktree) — out of scope; do not `npm install` to fix it.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
