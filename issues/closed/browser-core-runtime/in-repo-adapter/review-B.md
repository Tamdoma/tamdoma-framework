# Review B: in-repo-adapter

Base: `3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65`
Reviewed head: `569701832` (two commits on `in-repo-adapter`)

## Findings

### Fix

**F1 — Owner record can name a daemon that never bound (criterion 3).**
`runDaemon` writes `browser-core-<targetId>.owner.json` immediately before `server.listen(sp)` (`cdp-core.mjs:2237-2238`). Under a concurrent spawn from two checkouts — the exact scenario this feature coordinates — the losing daemon's `listen` fails with EADDRINUSE after its record write already landed. Interleaving: daemon B attaches faster, writes record-B, binds; daemon A finishes attach, writes record-A (overwrites), listen fails, exits. The record then names dead daemon A while live daemon B serves the socket, so every checkout refuses B's daemon until it idles out (~20 min). The criterion requires the record to identify "the adapter path that started each daemon"; here it records one that did not start it. Fix: write the record inside the `server.on('listening')` handler (or `server.listen(sp, cb)`) so only the bound daemon writes. The residual gap — a client connecting between bind and the listening handler — is sub-millisecond and fails safe (unowned → refused, retry on next invocation).

### Nits

**N1 — `discovery.test.mjs` "honors CDP_HOST override" no longer proves host usage.** The assertion now compares against the stub's fixed `webSocketDebuggerUrl`, which is identical whether the probe hit `localhost` or `127.0.0.1`. The test still exercises the path; the name overstates coverage. Acceptable as-is since host honoring is incidental after the live-URL change.

**N2 — Residual "install site" wording in `.claude/browser-core/README.md:21,25`.** "source/install drift" and "npm dependencies at the install site" survive; harmless prose, not the deleted install story.

## Verification evidence

- `bun run browser-core:test`: 165 pass, 0 fail, 2 skipped (integration skips without browser).
- `bun run hooks:selftest`: 1436 pass, 0 fail.
- `bun run hooks:parity`: 13/13. `bun run contracts:verify`: ok (pre-existing warnings).
- `node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" --self-check`: `{"ok":true,...}` both engines.
- Grep: no `install.mjs|browser-core:install|verify-install|skills/browser-core` references outside intentional fixtures (`scanner-negative/`, `bypass-case.md`, `classifier-cases.json`, `hook-cases.json`) and `issues/` history.
- Tests use real `net.Server` sockets and HTTP stubs, not mocks of the unit under test; negative tests cover unowned/foreign refusal and stale-UUID.
- No AREA.md files in the diff; no `issues/` files on the branch.

## Notes

- Second commit `569701832` swept residual global-skill references found during review (`browser-default.md:39,103`, `browser-packs/README.md`, `data-led-pr-campaign.md`); one rewording initially tripped the default-browser-policy scanner and was reworded again — selftest green after.
- `checksums.json` regenerated after the last `.ts` change; diff noise limited to `_generated` plus stale-base entries (lesson 2026-09-14).

## Verdict

**fix** — F1 is a concrete defect against criterion 3's ownership record.
