# Review A: live-port-discovery

Base: `1865e8bd3a710f20a6ecdc0a2d3cce3b2ccf5507` — reviewed head: `a64f148aa` (1 commit, 3 files: cdp-core.mjs, discovery.test.mjs, port-override.test.mjs). Debate off; no positions/rebuttal files, expected.

## Verification evidence

- `node --test --test-concurrency=1 "tests/unit/**/*.test.mjs"` (from `.claude/browser-core/`): 134 pass / 0 fail — matches report.
- `bun run hooks:parity`: 13 pass / 0 fail. `bun run contracts:verify`: `contracts: ok` (pre-existing warnings only).
- `probeCdpVersion` extraction verified verbatim against base `applyPortOverride` fetch/ok/json block; only the timeout is parameterized (5000ms caller, 1000ms discovery). `applyPortOverride` keeps `webSocketDebuggerUrl` validation, `new URL` parse, port-file write, `CDP_PORT_FILE` set — criterion 5 holds.
- `devToolsCandidatePaths` untouched — criterion 3 holds; ordering tests now run a live stub so probing succeeds.
- `getWsUrl` callers: only the three awaited call sites in cdp-core.mjs (:1749, :2307, :2320) plus the two test files — no missed sync caller.
- No `AREA.md` files in the diff; no area-path check needed.
- Criteria 1, 2, 4 covered by the three new/rewritten discovery tests (dead-first/live-second, all-dead `dead_candidates` deepEqual, malformed → `{port: null, reason: 'invalid_port_file'}`). Tests use real HTTP stubs, no mocks of the unit under test.

## Findings

### Nits

- **N1 — `invalid_port_file` doc row is stale.** `.claude/skills/_shared/subroutines/connectors/browser-automation.md:171` lists `invalid_port_file` in the error-code table, but the code is no longer thrown anywhere — it survives only as a dead-candidate `reason` string. Plan D3 made this change deliberately; the doc now describes a throw that cannot happen. Doc/index authorship belongs to B.
- **N2 — CDP_HOST test binds to `localhost`.** The rewritten override test asserts `ws://localhost:...` against a stub listening on `127.0.0.1`. Passes here (Node's fetch tries both families), but depends on `localhost` resolving to a family the stub serves. Acknowledged in the report; acceptable.

### Notes (not findings)

- Added `Number.isFinite(port)` check in `getWsUrl` hardens a latent hole: a non-numeric line 1 previously produced `ws://host:NaN/...`; now correctly a dead candidate. Consistent with D3's intent.
- `dead_candidates` is present (possibly empty) whenever `ChromeNotFoundError` throws; `errors.test.mjs` unchanged and passing since the field is optional.

## Verdict

`nits` — all six acceptance criteria verified, blocking checks green, no defects.

## Re-check after check.fix (round 1)

Repair diff `a64f148aa..67ff3161d`: doc-only, two rows in `browser-automation.md`'s error-code table.

- N1 resolved: `chrome_not_found` row now points at `context.dead_candidates`; `invalid_port_file` row states it surfaces only as a `dead_candidates` reason, never thrown top-level. Verified against code — `invalid_port_file` exists only as `reason:` strings in `getWsUrl` and one test assertion.
- No code changed; checks not rerun (doc-only diff, prior run green).
- No defect introduced by the repair.
- N2 (CDP_HOST test binds `localhost` against a `127.0.0.1` stub) remains open — still a nit, not blocking.

Re-check verdict: `nits`.

## Merge evidence

- Rebased onto `origin/main` `10bdb4906` (clean, no conflicts); new head `68b0e2cb7`.
- Post-rebase checks: `bun run hooks:parity` 13/0, `bun run contracts:verify` ok (pre-existing warnings), `bun run hooks:selftest` 1327/0, browser-core unit suite 134/0.
- Pushed `HEAD:main` fast-forward: `10bdb4906..68b0e2cb7`.
