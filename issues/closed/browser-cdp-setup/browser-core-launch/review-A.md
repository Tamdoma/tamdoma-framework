# Review A: browser-core-launch

- Base: `786aead6e0516fe5179605fb257bfde36dfab394`
- Reviewed head: `58ccd89ba` (`browser-core-launch: add launch operation for agent-started debug browser`)
- Debate artifacts: none (plan.md states `debate: yes` produced no positions/rebuttals; nothing to integrate)

## Verification evidence

- `AKROGON_BASE=786aead… bun run hooks:parity` → 13 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings in `test-audit-backlink-portfolio`, unrelated).
- `bun run hooks:selftest` → 1317 pass, 0 fail; includes new `raw google-chrome-stable debug launch stays blocked`.
- `cd .claude/browser-core && npm test` → 157 tests, 155 pass, 0 fail, 2 skipped (pre-existing). The new integration test `launch starts a real browser, pins its port, and list attaches` ran and passed (not skipped) — a real Chrome launched, port file written, `list` attached, process group killed.
- AREA.md path check: all 28 paths named by `.claude/hooks/AREA.md` and `.claude/skills/AREA.md` exist.
- `git diff` confirms no change to `browser-policy.ts`, `fixtures/browser-policy/`, or `package.json` (do-not list respected).
- Both docs contain the `launch` row, `CDP_BROWSER_BINARY`, `CDP_PROFILE_DIR`, and all six binary names.
- Out-of-brief edits (`pack-manifest-shared.ts`, `browser-pack.schema.yaml`) verified as forced: `pack-registry.test.ts` `checkConnectorDocMatchesAdapter` fails on doc↔`CANONICAL_BROWSER_OPS` drift, and `schema enum contains every declared browser-pack op` fails on enum drift. Both edits are the minimum to keep blocking checks green.
- `cdp-core.mjs` `main()`: `launch` dispatched before `NEEDS_TARGET` gate; `--port launch` rejected by `PORT_COMMANDS` exclusion (exit 1) and by the adapter (exit 2); error envelope path confirmed via `main().catch` → `toJSON()`.
- `browser-policy.ts` `hasBlockedChromeLaunch` confirmed: `google-chrome-stable` matches `CHROME_EXECUTABLE_NAME`, `--remote-debugging-port=` matches `REMOTE_DEBUGGING_PATTERN` → `chrome-debug-launch` blocked. Inline test is correct and mocks nothing.

## Findings

### Fix

None.

### Nits

- N1 — `cdp-core.mjs` `launchBrowser`: `new URL(match[1])` inside the stderr `data` handler is not wrapped. A malformed ws URL would throw uncaught instead of rejecting with `browser_launch_failed`. Practically unreachable (Chrome always emits a valid ws URL), so not a defect.
- N2 — `child.on?.('error'|'exit', …)` uses optional chaining on a method `ChildProcess`/`EventEmitter` always has. Harmless; reads as defensive noise.

## Verdict

`nits` — all six acceptance criteria verified with live evidence; no Fix-level defects.

## Merge evidence (slot A)

- Rebase onto `origin/main` (`d873a5e8b`): one conflict in `connectors/browser-automation.md` — sibling leaf `live-port-discovery` rewrote the `chrome_not_found` row (`dead_candidates`); resolved by keeping upstream's row plus this leaf's `browser_not_installed`/`browser_launch_failed` rows.
- Post-rebase checks on `c7deede9e`: `hooks:parity` 13/13, `contracts:verify` ok (pre-existing warnings), `hooks:selftest` 1329/1329, `npm test` in `.claude/browser-core` 157 pass / 0 fail / 2 skipped (pre-existing).
- Second rebase onto `acb38660f` (upstream `root-linter` landed mid-merge): clean, no conflicts. Checks re-run: `hooks:parity` 13/13, `contracts:verify` ok, `hooks:selftest` 1329/1329, `npm test` 157 pass / 0 fail / 2 skipped.
- Push: `acb38660f..4c5f3584e HEAD -> main` fast-forward.
