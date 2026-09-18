# Review A: in-repo-adapter

- Base: `3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65`
- Reviewed head: `569701832` (two commits: `3b07ebe62` implementation + `569701832` doc sweep, 38 files)
- Debate artifacts: none (`debate: "no"` — expected)

## Verification evidence

- `AKROGON_BASE=3f7b9b6… bun run hooks:parity` → 13 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings in `test-audit-backlink-portfolio`, unrelated).
- `bun run hooks:selftest` → 1436 pass, 0 fail; deleted `browser-core-install.test.ts` absent as expected.
- `cd .claude/browser-core && node --test` → 167 tests, 165 pass, 0 fail, 2 skipped (integration skips without browser). New `daemon-ownership.test.mjs` (6 tests) and stale-UUID/`missing_ws_url` discovery cases all pass.
- Scratch consumer: `node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" --self-check` → `{"ok":true,…}` both engines ok (criterion 5).
- `checksums.json` verified: all 211 listed hashes match current file contents; unlisted files are generator/script/fixture exclusions. Extra hash churn (`index.ts`, `batch-scripts.test.ts`, `freshness-predicates.ts`, `write-lane-reachability.test.ts`, `validate-handoff-schema.test.ts`) is stale-base correction, not tampering — recomputed hashes match disk.
- Global-skill sweep: zero remaining `skills/browser-core`, `browser-core:install*`, `install.mjs`/`uninstall.mjs`/`verify-install.mjs` references outside intentional blocking fixtures (`scanner-negative/`, `bypass-case.md`, `classifier-cases.json`, `hook-cases.json` — kept per plan D8).
- No AREA.md files in the diff; nothing to path-check.
- `git status` clean; no `issues/` artifacts in the worktree.

## Criterion trace

- C1: three scripts deleted, both `package.json` files cleaned (description rewritten), all named docs updated. PASS.
- C2: connector Runtime shape states checkout requirement + `node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" <op>`; `browser-default-chain.ts` canonical constant updated and its test enforces doc↔constant equality. PASS.
- C3: owner record written before `server.listen` (mode 0o600, `{adapter_path, pid, started_at}`); `daemonOwnership` classifies owned/foreign/unowned; connect and stop gates refuse without killing; owner path in `context.owner`. Tests prove live-socket refusal for unowned and foreign records, owned connect, stop refusal. PASS (two-checkout coverage is via record content, which is what the gate reads — report's stated limitation is accurate).
- C4: `getWsUrl` returns the live `webSocketDebuggerUrl` verbatim after `ws:`/`wss:` validation; port-file line 2 never returned; `missing_ws_url` dead-candidate reason added. Stale-UUID test proves LIVE-UUID returned over STALE-UUID. PASS.
- C5: all checks green (above). PASS.

## Findings

### Fix

None.

### Nits

- N1 — `stopDaemons` refusal message (`cdp-core.mjs:2364`) reports `(foreign|unowned)` but not the recorded owner path, while the connect refusal carries `context.owner`. Criterion 3(B)'s "owning path reported when known" is satisfied at the connect surface; the stop message is a minor diagnostic gap only.
- N2 — `stopDaemons` unlinks the owner file after a successful `stop` (`cdp-core.mjs:2375`), duplicating the daemon's own shutdown unlink. Harmless redundancy; also covers a daemon that exits without cleanup.

## Verdict

`nits` — all five done-criteria verified with live evidence; no Fix-level defects.

## Re-check after check.fix (round 1)

- Prior reviewed head: `569701832`; repair head: `612b23b2f` (one commit, `cdp-core.mjs` +5/-3).
- Peer F1 confirmed fixed: owner record now written inside the `server.listen(sp, cb)` callback, so only the daemon that bound the socket writes it. An EADDRINUSE loser exits via `server.on('error')` without touching the record; the record can no longer name a daemon that never bound. Residual bind→record gap is sub-millisecond and fails safe (unowned → refused, daemon left alive).
- My N1 addressed: `stopDaemons` refusal now reports `owner: <path>` when a record exists.
- N2 (redundant post-stop unlink) stands as a harmless nit.
- `node --test tests/unit/` → 154 pass, 0 fail (includes real-daemon CLI tests exercising the new write path).
- No defect introduced by the repair.

Re-check verdict: `ready`.

## Merge evidence (slot A)

- Rebase onto `origin/main` (`acf6fb15b`, sibling `dedicated-profile` landed): conflicts in `cdp-core.mjs` `getWsUrl`, `discovery.test.mjs`, `port-override.test.mjs` — the plan-D9 collision.
- Resolution keeping both true sides: sibling's pin-based attach-or-launch flow and override gates kept; this leaf's criterion-4 change integrated as the live `webSocketDebuggerUrl` returned verbatim from the pin-validity probe (validated `ws:`/`wss:`; missing/malformed → relaunch, matching the sibling's unusable-pin recovery). `pin.ws_path` is no longer returned, so a stale stored path can never be served. Launch path unchanged (its port file is written live by `applyPortOverride`).
- `discovery.test.mjs`: sibling file kept; `attach via valid pin` updated to assert the live URL; my stale-UUID and missing-ws-url tests ported to the pin model (stale `pin.ws_path` never returned; missing `webSocketDebuggerUrl` → relaunch). `port-override.test.mjs`: sibling file kept wholesale (my `versionBody` change was unnecessary under the pin model).
- Prior reviewed head: `612b23b2f`; rebase target: `acf6fb15b`; resolved head: `9c1969b87`.
- `git range-diff 3f7b9b6..612b23b2f acf6fb15b..9c1969b87`: commit 1 modified (conflict resolution above), commits 2-3 identical.
- Post-rebase checks on `9c1969b87`: `hooks:parity` 13/13, `contracts:verify` ok (pre-existing warnings), `hooks:selftest` 1436/1436, `browser-core:test` 177 pass / 0 fail / 2 skipped (integration skips without browser).
