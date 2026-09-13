# Implementation report: live-port-discovery

Changed files and reasons:
- `.claude/browser-core/scripts/cdp-core.mjs` — new exported `probeCdpVersion(host, port, timeoutMs)` extracted verbatim from `applyPortOverride`'s fetch/ok/json block; `getWsUrl()` now async, iterates `devToolsCandidatePaths()` in order, skips missing files, records malformed files as `{path, port: null, reason: 'invalid_port_file'}`, probes each existing candidate at 1000ms, returns the first that answers, throws `ChromeNotFoundError` with `{searched_paths, dead_candidates}` when none do. `applyPortOverride` delegates to `probeCdpVersion(host, port, 5000)`; its `webSocketDebuggerUrl` validation, port-file write and `CDP_PORT_FILE` set unchanged. `ChromeNotFoundError` JSDoc widened. `await` added at the three call sites.
- `.claude/browser-core/tests/unit/discovery.test.mjs` — env-isolation helpers copied from port-override.test.mjs plus `closedPort()`; all `getWsUrl()` calls awaited; malformed-file test now asserts the dead-candidate entry; added dead-first/live-second test (criterion 1) and all-dead `dead_candidates` test (criterion 2).
- `.claude/browser-core/tests/unit/port-override.test.mjs` — ordering tests start a live stub and write its port into the winning file (hardcoded ports are dead and would fail probing); all `getWsUrl()` assertions awaited.

Tests run:
- `node --test --test-concurrency=1 tests/unit/discovery.test.mjs tests/unit/port-override.test.mjs` → 22 pass / 0 fail (3 fail before implementation — red-first confirmed).
- `node --test --test-concurrency=1 "tests/unit/**/*.test.mjs"` → 134 pass / 0 fail.
- `bun run hooks:parity` → 13 pass / 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only).

Known limitations:
- `tests/integration/**` fails at baseline (`jpeg-js` not installed in this worktree) — pre-existing, out of scope per plan.
- `getWsUrl` costs up to ~1s per dead candidate; worst-case discovery latency grows linearly with stale port files on disk.
- `CDP_HOST` discovery test now uses `localhost` instead of unreachable `10.0.0.5` — the probe must succeed, so an unroutable host can no longer be asserted.

Unverified criteria: none.

## Repair round 1 (check.fix)

Finding: F1 (review-B) / N1 (review-A) — `browser-automation.md` listed `invalid_port_file` as a thrown error code; post-diff it exists only as a `dead_candidates[].reason`.

Repair: `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — `chrome_not_found` row now describes the probe-and-dead-candidates behavior; `invalid_port_file` row states it surfaces only as a `dead_candidates` reason, never thrown top-level. Doc-only change, no code touched.

Before: `a64f148aa` — after: `67ff3161d`.

Tests run: `bun run contracts:verify` → `contracts: ok` (pre-existing warnings); `bun run hooks:parity` → 13 pass / 0 fail. Unit suite unchanged (no code change).
