# Implementation brief: browser-port

## 1. Goal

browser-core exposes its CDP port through a port file or `--port` flag (plan D1–D7). One mechanism: leading `--port <N>` on both entrypoints resolves the ws path via `/json/version`, writes `RUNTIME_DIR/DevToolsActivePort`, pins `process.env.CDP_PORT_FILE`; the runtime port file joins discovery after the env override.

## 2. Acceptance criteria

1. `browser-core.mjs` writes `DevToolsActivePort` under its run directory and accepts `--port`; `cdp-core.mjs` reads either.
2. A fixture launch with `--port` connects; one with the port file connects.
3. `--port` rejected (usage error) on `stop`, render-engine commands, and meta commands; invalid values (`abc`, `99999`, missing) rejected without any fetch.
4. `port_unreachable` (retryable) on connect/timeout/non-2xx; `invalid_version_response` on malformed payload; no file written on failure.
5. `cd .claude/browser-core && npm test` green; `bun run hooks:parity && bun run contracts:verify` exit 0.

## 3. Read-first

- `.claude/browser-core/scripts/cdp-core.mjs` — `devToolsCandidatePaths`, `getWsUrl`, `USAGE`, `main()`
- `.claude/browser-core/scripts/browser-core.mjs` — `COMMAND_MAP`, `runEngine`, `buildUsage`, `main()`
- `.claude/browser-core/scripts/render.mjs` — `WINDOWS_CHROME_CANDIDATES` (:46), `resolveChromeBinary`, launch helpers
- `.claude/browser-core/tests/unit/{discovery,cdp-core-cli,runtime-dir}.test.mjs`, `tests/integration/render.launch.test.mjs`
- `.claude/browser-core/SKILL.md` env knobs
- Skill folder `ponytail.md`

## 4. Change list and needed interfaces

- `cdp-core.mjs`: `applyPortOverride(port): Promise<string>`; `devToolsCandidatePaths` order `[CDP_PORT_FILE?, RUNTIME_DIR/DevToolsActivePort, ...profiles]`; leading `--port` parse in `main()`; `USAGE` line.
- `browser-core.mjs`: leading `--port` parse, rejection set, `applyPortOverride` call, `buildUsage` text.
- `render.mjs`: `win32.join` for `WINDOWS_CHROME_CANDIDATES` (pre-existing red test).
- New `tests/unit/port-override.test.mjs`, `tests/integration/port-flag.test.mjs`; SKILL.md env knobs.

## 5. Do-not

- No new npm dependencies — Node 22 built-in `fetch`/`WebSocket` only.
- No changes to `browser-policy` hook or anything outside `.claude/browser-core/` — design exclusion.
- No forwarding `--port` into engine argv — env pin carries it.
- No fallback when `/json/version` fails — error out per D2.
- Mismatch → return evidence to B, do not widen scope.

## 6. Ordered steps

Two delegated units, sequential: brief-1 (cdp-core + adapter + unit tests + docs + win32 fix), brief-2 (integration fixtures + npm ci + full suite assist).

## 7. Commands

Workers run targeted changed tests only: `cd .claude/browser-core && node --test --test-concurrency=1 <changed test files>`. B runs full `npm test` + `bun run hooks:parity && bun run contracts:verify` (AKROGON_BASE=20816b5b316de5a424eba23bb91363577a4fd98d).

## 8. Done-when

All criteria verified with pasted command output; integration fixtures pass or skip-with-reason on missing Chrome (chromium exists at /usr/bin/chromium).

Changed files and reasons: `scripts/cdp-core.mjs` (applyPortOverride, runtime port-file candidate, --port parse, USAGE), `scripts/browser-core.mjs` (--port parse, rejection set, applyPortOverride call, buildUsage), `scripts/render.mjs` (win32.join — pre-existing red test repair, plan D6), `tests/unit/port-override.test.mjs` + `tests/integration/port-flag.test.mjs` (new), `tests/integration/render.{launch,parity,pipeline}.test.mjs` (pre-existing failures repaired: stale NDJSON key order, absent parity fixtures → skip), `SKILL.md` (env knobs).
Tests run: `node --test tests/unit/` → 130 pass 0 fail; `npm test` → 141 tests, 139 pass, 2 skipped (parity fixtures never committed), 0 fail; `bun run hooks:parity` → 36 pass 0 fail; `bun run contracts:verify` → ok (pre-existing warnings only); `tsc` on new files → 0 errors (package gate pre-existing red, ~350 errors incl. malformed jsconfig.json — untouched, out of scope).
Known limitations: runtime DevToolsActivePort persists after browser exit and shadows profile discovery until overwritten/deleted (plan open limitation); `--port` leading-position only; parity/pipeline tests skip until fixtures are committed; `npm run typecheck` remains red package-wide (pre-existing).
Unverified criteria: none — both done-criteria verified against real headless chromium (/usr/bin/chromium).

## Repair round 1 (review-A F1/F2/N1/N2)

Changed files and reasons: `scripts/browser-core.mjs` (F1: catch prints `Error:` + `e.toJSON()` for BrowserCoreError), `scripts/cdp-core.mjs` (N1: `PORT_COMMANDS` positive set validates command before fetch), `tests/integration/render.{parity,pipeline}.test.mjs` (F2: catch rethrows non-fixture import failures; pipeline gained a guard test), `tests/unit/port-override.test.mjs` (N2: hoisted tmp dir + cleanup; new F1/N1 assertions).
Tests run: `npm test` → 144 tests, 142 pass, 2 skipped, 0 fail; `hooks:parity` 36/0; `contracts:verify` ok; live checks: adapter `--port 1 list_tabs` → exit 1 with `port_unreachable` JSON; `cdp-core --port 1 bogus_cmd` → exit 1, no file written.
Repair commits: 12541c437 → b721d468.
Known limitations: unchanged from above.
Unverified criteria: none.
