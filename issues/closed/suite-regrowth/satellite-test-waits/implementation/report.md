# Implementation report: satellite-test-waits

Serial-solo run: the plan holds three units but every wave holds one, so A implemented all units with no workers (plan D8; criterion 4's solo wall-times are leaf evidence and parallel browser launches would corrupt them).

Base: `4884e34cb76ed56c8a84560a7ba3d958ba8fdd50` (AKROGON_BASE, re-read after refresh; refresh rebased onto `origin/main` 4884e34cb7 — no movement, no conflicts).
Committed head: `f07950eb54bb5004c8b6d571eaa77ab0d8af2380`.
Commits: `214c46546f` (criterion tests, plan pass) + `f07950eb54` (product seams).

## Changed files and why

- `.claude/skills/_shared/libraries/page-measure.mjs` — `OP_TIMEOUT_MS`/`LAUNCH_TIMEOUT_MS` exported; `bcOk(runtimeDir, args, opts)` threads `opTimeoutMs` to the one-shot kill timer and `bcSession`; a session pins its first call's bound for the watchdog and `closeSession` grace while each request takes its own `opts` bound; `launchIsolatedBrowser(opts)` bounds `launchBrowser`'s DevToolsActivePort wait via `attemptLaunch`. No existing call site changed.
- `.claude/skills/_shared/libraries/page-measure.d.mts` — declares the two exported constants, `OperationBoundOptions`, `LaunchBoundOptions`, the optional params, and `bcOk`'s real `Promise<string>` return (the declared `Promise<void>` never matched the implementation; fixed on the touched line).
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `DILUTOR_TIMEOUT_MS` exported plus `AuditProbeOptions { dilutorTimeoutMs? }` on `runPerSite`/`runNamedCheck` threaded to `fetchDilutorOnce`'s `AbortSignal.timeout`.
- Five test files as committed at plan (`214c46546f`), unchanged since: two session tests inject `opTimeoutMs` (4000/3000) with scaled stub delays and elapsed assertions; the launch-failure test injects `launchTimeoutMs: 2000` with the sleeper's sleep detached from inherited FDs so the stderr pipe closes on kill (a foreground `sleep 20` held `close` ~20 s per attempt — verified by a scratch spawn probe during planning); the `/hang` fixture case passes `{ dilutorTimeoutMs: 250 }` and asserts `elapsed < 15000`; the private-browser file builds the font fixture once in `beforeAll`; two new tests assert the real default values.

## Criterion 1 — each changed test still fails its fault

Each red shown once against the fault it guards, on the leaf branch's real code (temporary fault edits, reverted after each run):

| Test | Behavior it still proves | Fault injected | Red shown |
|------|--------------------------|----------------|-----------|
| a request that times out fails ambiguous, is never replayed, and its late reply is discarded | session request dies at its injected deadline, is not retried, and a late reply is discarded by settled id while a sibling is pending | `session.pending.get(msg.id)` → first pending entry (reply misdelivery) | `impl-timeout-fault-red` exit 1 at 4.0 s, `expect(slowResult).not.toBe("resolved")` |
| a silent or dead serve fails its pending once and the next op starts fresh | a silent session's pending op fails once as ambiguous and a fresh serve answers the next op | `retireSession` resolves pending `{status:0,'SERVED'}` (failed-once broken) | `impl-silent-fault-red` exit 1 at 3.0 s, `rejects.toThrow(/blepsis open_tab failed/)` |
| launch failure cleans both link and runtime dir | a launch that never writes DevToolsActivePort removes the minted pm- link and real dir | `removeBrowserRuntime` skipped in `launchIsolatedBrowser`'s catch | `impl-launch-fail-fault-red` exit 1 at 10.0 s, `link survives launch failure` |
| dilutor liveness timeout retries once then halts dead | a hung dilutor aborts at the probe bound, retries once, and halts dead naming `timeout` | `dilutorRetryable` returns false for `timeout` (no retry) | `impl-dilutor-fault-red2` exit 1, `condition failed: timeout retried once` |
| private browser boundary (5 tests) | shared read-only fixture — pure setup sharing, no red required (suite-cuts Q2) | n/a | file green `impl-private-browser-after` |

## Criterion 2 — defaults keep value checks; other callers unchanged

- `bun test ./.claude/skills/_shared/libraries/page-measure.test.ts -t "default bounds"` → pass (`impl-defaults-green`); `bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts -t "default bound"` → pass. Both fail when the exported default changes or is absent (plan reds: `plan-defaults-unseamed-red` `Expected 30000 Received undefined`, `plan-dilutor-default-unseamed-red2` `Expected 20000 Received undefined`).
- Zero callers outside the two libraries and the three test files pass any bound: `grep -rn "opTimeoutMs\|launchTimeoutMs\|dilutorTimeoutMs"` over `.claude/` minus those files returns nothing (`impl-caller-grep`, empty output). `test:audit-satellite-network` green (`impl-audit-satellite-network-solo-after`, 331 pass) and `akrogon verify` cheap green cover every other caller on the default path.

## Criterion 3 — font fixture built once, tests pass alone

- `fontFixtureSite` has exactly one call site in the file, the `beforeAll` build (`impl-build-count`); every consumer is read-only (`packageDirWithUnusedFont` clones before mutating; `assertSiteFonts`/`chromeVersion`/`serveStatic`/`gateServer` write nothing under `siteRoot`).
- All six tests green under `--isolate` (`impl-private-browser-after`, 82.7 s) and each green solo via `-t`: held font check (23.2 s), CDP connection lost (843 ms + 0.7 s over two solo runs at plan and implement), bystander (1.9 s), after a font check ends (25.5 s), private launch picks (4.2 s), lighthouse user agent (3 ms) — `impl-solo-c3-test2`, `impl-solo-c3-rest`, `plan-private-browser-solo-after`.

## Criterion 4 — times

Measured solo in this worktree; before at plan on the clean base tree, after on head `f07950eb54`. Bun-printed test time and wall `real` where both exist.

| Measure | Before | After | Log (after) |
|---------|--------|-------|-------------|
| "a request that times out…" | 34.3 s test / 34.5 s wall | 5.3 s test / 5.4 s wall | `impl-solo-tests-after` |
| "a silent or dead serve…" | 30.1 s test / 30.2 s wall | 3.1 s test / 3.2 s wall | `impl-solo-tests-after` |
| "launch failure cleans both link and runtime dir" | 31.1 s test / 31.1 s wall | 10.0 s test / 10.0 s wall | `impl-solo-tests-after` |
| dilutor `/hang` case, `--only` solo | 40.7 s wall | 1.1 s wall | `impl-dilutor-solo-after` |
| private-browser file (`--isolate`) | 99.9 s | 82.7 s | `impl-private-browser-after` |
| font fixture build (share of file time) | 271 ms (~0.3% of 99.9 s; ×5 ≈ 1.3 s) | 371 ms (~0.4% of 82.7 s; ×1) | `impl-font-build-share-after` |
| `bun run test:audit-satellite-network` solo | 5m31s wall (bun 240.3 s, 329 tests) | 3m03s wall (bun 131.2 s, 331 tests) | `impl-audit-satellite-network-solo-after` |
| `bun run test:satellite-network` solo | 5m37s wall (bun 337.3 s, 209 pass 1 skip) | 5m48s wall (bun 347.7 s, 209 pass 1 skip) | `impl-satellite-network-solo-after` |

Every changed test is lower after; the `/hang` case dropped 40.7→1.1 s. The private-browser file dropped ~17 s — the five fixture builds saved only ~1.1 s (build ≈0.3 s), the rest is run-to-run variance on ~20 browser launches, which the criterion records but does not gate. `test:satellite-network` is ~10 s slower after — recording-only per the criterion ("recorded too"); its only leaf change is the private-browser file and the file itself is faster.

## Checks and verify

- `akrogon verify` on head `f07950eb54`: **green** (checks `cheap`: bun install + own-modules + framework:verify:cheap on a fresh checkout).
- Changed-tests green run on the committed diff: `impl-changed-tests-green` exit 0 (four tests, 5.3/3.0/10.0 s, dilutor PASS).
- No advisory commands configured; `full` empty; `merge_checks` runs at merge only.

## Grant count lines

No grants in `readiness.yaml`; no paid or live launches this pass.

## Known limitations

- The launch-failure test now proves cleanup for the `timeout after N ms` transient diagnostic (the injected bound), not `exited N during launch`; both are transient under the same retry/cleanup code path, and the fault red confirms the guard still fires.
- The `test:satellite-network` regression (~10 s) is inside run-to-run variance observed on this host (the file's own share is browser launches); nothing in the leaf's diff adds time to it.

## Proof-command corrections

None. Every criterion used the plan's commands as written.

## check.fix — red merge ending (2026-11-21)

Merge attempt `6422f5af-b5c9-4a44-8d4b-759a9dccf86e` was rejected: `akrogon verify --attempt` ran `bun run framework:verify` (merge_checks) on merge-base `6d1f33ab6693b0b58f39ff4b72960da70db135f7` + tested top `dfc0e1251368cc91816ab46d9a947900e90fee1d`; it exited 1 after 903 s on retry with one failure: `capture enforces its settle bound while a load handler blocks page tasks` in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10760`, `Expected: < 1800, Received: 2404` (`implementation/check-verify-1795298265769-232547.log`). The first attempt's failure (`capture-review.test.ts` timeout) cleared on retry; B's known-red judgment could not clear the gate because base `6d1f33ab66` already held a whole-green merge receipt where both failing titles passed.

- Causal check: the failing test exercises `captureSite`/`unchanged-output.ts` with a shared Playwright browser; nothing in that path imports `page-measure` or `audit-core`, so the leaf diff holds no plausible cause. Prior merge-ledger runs record the same failure (recorded in `review-B.md`).
- Reproducing command on the rejected head: `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'capture enforces its settle bound while a load handler blocks page tasks'` → **green** (1 pass, 672 ms; `check checkfix-reproduce: 0 implementation/check-checkfix-reproduce-1795298342349-1017479.log`). Green rerun means no repair and no commits this pass.
- Refresh: branch already at the rejected top `dfc0e12513` on base `6d1f33ab66`; `origin/main` unmoved.
- `akrogon verify` on committed head `dfc0e1251368cc91816ab46d9a947900e90fee1d`: **green** (`check cheap: 0 implementation/check-cheap-1795298405163-1023912.log`).
- Prior reviewed base `4884e34cb7` / head `f07950eb54`; handed-off base `6d1f33ab66` / head `dfc0e12513` (B's rebase, range-diff matched, recorded in `review-B.md`).
