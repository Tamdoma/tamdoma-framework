# Implementation report: in-repo-adapter

Base: `3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65`
Head: `612b23b2f` on branch `in-repo-adapter` (three commits)

Commits: `3b07ebe62` implementation (36 files, +560/-556) → `569701832` doc sweep during B review (4 files) → `612b23b2f` repair for review F1 (1 file, +5/-3).

## Repair round 1 (review F1 + A N1)

- `cdp-core.mjs` `runDaemon`: owner record write moved into the `server.listen(sp, cb)` callback so only the bound daemon writes it — a losing daemon in a concurrent cross-checkout spawn can no longer leave a record naming a process that never started.
- `cdp-core.mjs` `stopDaemons`: refusal message now appends `, owner: <path>` when a record exists (A N1).
- `node --test tests/unit/` 154/154 green; `hooks:parity` 13/13; `contracts:verify` ok.

## Changed files and reasons

**Runtime (worker 1, brief-1):**
- `.claude/browser-core/scripts/cdp-core.mjs` — owner record `browser-core-<targetId>.owner.json` written before `server.listen`, deleted in `shutdown().finally` and after successful `stop`; `daemonOwnership` (`owned|foreign|unowned`); connect/stop gates throwing `daemon_foreign` (never kills); `getWsUrl` returns the live `webSocketDebuggerUrl` (validated `ws:`/`wss:`), `missing_ws_url` dead-candidate reason; exports for tests.
- `tests/unit/daemon-ownership.test.mjs` — new: classification, unowned/foreign refusal with live-socket proof, owned connect, stop refusal.
- `tests/unit/discovery.test.mjs` — stale-UUID and `missing_ws_url` cases; existing cases updated to live-URL return.
- `tests/unit/{cdp-core-cli,stop-command}.test.mjs` — fake daemons write owner records (B repair: CLI `stop`/dispatch tests were refused as unowned).
- `tests/unit/port-override.test.mjs` — stub `webSocketDebuggerUrl` uses the stub's own port; assertions expect the live URL (B repair).

**Install-story deletion + docs (worker 2, brief-2):**
- Deleted `scripts/{install,uninstall,verify-install}.mjs`, `hooks/tests/browser-core-install.test.ts`; root `package.json` and `.claude/browser-core/package.json` script/description cleanup.
- Connector `browser-automation.md` rewritten to checkout entrypoint `node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" <op>`, checkout-required Discovery, `daemon_foreign` error row.
- Global-path/install prose updated in `SKILL.md`, `README.md`, `architecture.md`, `browser-default.md`, `browser-packs.md`, `getting-started.md`, `.claude/README.md`, `_principles.md`, `_shared/subroutines/README.md`, `write-network-link-plan` (3 files), `dev-cf-workers-setup` connector, five "global install unavailable" fallback lines, `verify-script-execution.js` adapter ladder.
- `classifier-cases.json`/`hook-cases.json`: three deleted-script entries removed; path-agnostic adapter entries kept.
- `hooks/checksums.json` regenerated last (B re-ran after the chain fix below).

**B repairs after workers:**
- `browser-default-chain.ts` — `CANONICAL_BROWSER_CORE_ENTRYPOINT` updated to the checkout form (selftest was red).
- `getting-started.md` — raw `node … browser-core.mjs` line replaced by a connector reference (default-browser-policy scanner violation).
- `cdp-core.mjs` — JSDoc on `readOwnerAdapterPath`, `Record<string, unknown>` cast for `body` (two new typecheck errors in an otherwise red-baseline file).
- `README.md` — "Shipped?" column renamed "Runtime?".

## Commands run

- Worker 1: `node --test tests/unit/daemon-ownership.test.mjs tests/unit/discovery.test.mjs` — red 8 pass/8 fail → green 16/0.
- B: `node --test tests/unit/` — 154/154 after owner-record and stub-port repairs.
- Worker 2: `AKROGON_BASE=3f7b9b6… bun run hooks:parity` (13 pass) + `bun run contracts:verify` (ok, pre-existing warnings).
- B full suite: `bun run browser-core:test` — 165 pass, 0 fail, 2 skipped (integration skips without browser); `bun run hooks:selftest` — 1436 pass, 0 fail; `hooks:parity` 13/13; `contracts:verify` ok.
- Scratch consumer: `node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" --self-check` → `{"ok":true,"skill":"browser-core","adapter":"unified",…}` with both engines ok.
- `npm install` in `.claude/browser-core` — dev deps were absent in the fresh worktree (jpeg-js etc.); needed for the render test lane.

## Known limitations

- Legacy daemons (no owner record) are refused everywhere including `stop`; they expire on the 20-min idle timer or manual kill, stale socket cleared on next failed connect (plan D10 — intended).
- `dedicated-profile` (unmerged sibling) rewrites `getWsUrl` and adds `adapter_path` in `browser-pin.json`; whichever merges second rebases. Naming aligned (`adapter_path`, module-path identity).
- `dev-cf-domain-purchase`'s `needs_browser_core_install` status enum kept — contract identifier, rename out of scope.
- `checksums.json` diff includes unrelated entries (`index.ts`, `batch-scripts.test.ts`) — generator walk-order/stale-base noise, not tampering (lesson 2026-09-14).

## Unverified criteria

- Criterion 3 "tested with a legacy unowned socket and two checkout paths": covered by unit tests (unowned live socket, foreign record, owned record) — no second real checkout was spawned; the foreign path is simulated by record content, which is what the gate reads.
- Criterion 5 live `list_tabs` against real Chrome not run (no browser session guaranteed); `--self-check` through the connector invocation form verified.
