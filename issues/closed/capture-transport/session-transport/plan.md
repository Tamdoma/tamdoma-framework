# Plan: session-transport

Debate on; positions and both rebuttals integrated. B's F1–F5 are resolved as recorded below; A's rebuttal resolutions (malformed lines, EOF owner-death, registry-before-teardown, case-survival assertion) stand.

## Decisions

- D1: `bc()` keeps its signature and result shape `{status, stdout, stderr, ...flags}`. After the unchanged dead-link `realpathSync` check (still the first failure surface, still names the missing target), args route on `SERVE_OPS.has(args[0]) && !(args[0] === 'stop' && args.length !== 2)`, where `SERVE_OPS` = `open_tab, navigate, eval, press_key, click, click_xy, scroll, screenshot, reload, set_viewport, emulate_media, set_script_enabled` (+ `stop` with exactly one target). Everything else — `--port` pins, `list_tabs`, `new_tab`, bare `stop`, anything future — takes today's per-call spawn block verbatim. No arg normalization, no fallback.
- D2: One lazy session per `realpathSync(runtimeDir)` in a module `Map`. The record: `{ child, pending: Map<id, {args, resolve, timer}>, lastAnswer, watchdog, dead }`, spawned with today's env (`BLEPSIS_RUNTIME_DIR`=link, `BLEPSIS_QUIET=1`, `CDP_PROFILE_DIR`=real `browser-profile`) plus the existing `browserEnvTags(runtime.dir)` ownership tags, so the serve child dies with its browser owner through the mechanism that already exists (B F3). `child.unref()` plus `stdin/stdout/stderr.unref()` and `watchdog.unref()`; per-request `setTimeout` stays referenced so an awaited op holds the event loop (B's accepted detail: natural-exit test proves release).
- D3: Reader line-buffers `child.stdout`; a parseable response settles `pending.get(id)` and bumps `lastAnswer` — only an answer that settles a pending id counts toward the silence clock (A rebuttal F1/F3). A valid response for an expired/unknown id is the criterion-5 "late reply", silently discarded. An unparseable line or a response of invalid shape is logged once to `process.stderr` as `page-measure: blepsis serve protocol violation: <line head>` and discarded — it is not an answer; the pending request's own 30 s deadline fails it (B F5 narrowed to boundary behavior).
- D4: Per-request deadline `OP_TIMEOUT_MS` (30 s, unchanged). Expiry deletes the id and resolves `{status:1, stdout:'', stderr:'blepsis serve: no response within 30000 ms: <args>', viaSession:true, ambiguous:true}` — never replayed. On expiry the entry checks `silenceExceeded`: if `Date.now() - lastAnswer >= OP_TIMEOUT_MS` (anchor = session start when never answered; B F2's lone-silent-request tie-break), the session is retired in the same tick — killed, registry entry deleted only if still current, all remaining pending failed once as ambiguous.
- D5: `silenceExceeded` watchdog (unref'd interval) retires a session with `pending.size > 0` and silence ≥ 30 s since `lastAnswer`; the window is anchored when an idle session gains pending work and re-anchored only by answers, never by new submissions (B F2). Child `exit`/`close` or a stdin write failure retires the session identically. Retirement = `registry.delete` (if still mapped) + kill + every pending resolved once as `{status:1, ..., viaSession:true, ambiguous:true}` with the child stderr tail attached.
- D6: Session results carry `viaSession: true`. `bcRetryable` branches: `r.viaSession ? envelopeSaysRetryable(r.stderr) : <today's heuristic unchanged>` (B F1 — the empty-output "engine died" rule stays one-shot-only because over a session a returned failure proves the op ran). `bcTransient` and `bcOk` unchanged in shape: two retries with 2 s waits apply only to a returned `retryable: true` envelope on `open_tab`/`navigate` (`list_tabs`/`new_tab` still reach `bcTransient` through the one-shot path).
- D7: Old blepsis: child exits having answered zero requests with stderr containing `unknown command` → the pending request resolves `{status:1, stderr: 'blepsis serve unsupported: ' + tail + ' ' + BLEPSIS_INSTALL, viaSession:true}` (not ambiguous — the op provably never ran); `bcOk` throws `blepsis <op> failed: ... Install blepsis: ...`. Spawn `error` keeps today's `spawnError` path. Never a per-op fallback.
- D8: `closeSession(runtimeDir)` — registry delete first, then `child.stdin.end()`, pending keep resolving during drain, bounded by `OP_TIMEOUT_MS + 2 s` after which the child is killed; resolves when the child is gone (B F3). Called first inside `closeBrowser` (before the bare `stop`), and inside `launchIsolatedBrowser`'s catch before `removeBrowserRuntime`. `closeCaseBrowser` unchanged.
- D9: The file-header claim "Page ops spawn `blepsis`" is updated in the same edit; no markdown doc changes.
- D10: Test harnesses get a session-aware twin of today's fake blepsis (bun script): non-serve argv logs `spawn <args> pid=<pid>` and answers per an env `BLEPSIS_STUB_PLAN` JSON; `serve` reads NDJSON, logs `serve <args> pid=<pid>` to `requests.log`, and replies `{id, status, stdout, stderr}` honoring `delay`, `drop`, `die`, `stdout`, `stderr`, `status` per args-joined key (`'*'` fallback), exiting 0 on stdin end.
- D11: The storefront shim becomes a bun passthrough: non-serve argv logs to `procs.log` and `ops.log` then `Bun.spawnSync` real blepsis with inherited stdio; `serve` logs `serve` to `procs.log`, spawns real `blepsis serve`, streams stdin chunks through while appending each request's `args.join(' ')` to `ops.log`, `stdout`/`stderr` inherited. This keeps criterion-9's counting surface byte-identical while adding the criterion-1 process surface.
- D12: Serial-solo: one unit of test changes committed first (red where required), then the product change; the capture-equality runs are report evidence, not tests.

## Read first

- `.claude/skills/_shared/libraries/page-measure.mjs` — `bc` (~:340), `bcRetryable`, `bcTransient`, `bcOk`, `TRANSIENT_RETRY_OPS`, `launchBrowser` pin, `closeBrowser`, `openCaseBrowser`/`closeCaseBrowser`.
- `/home/ivan/Work/infra/blepsis/scripts/serve.mjs` and `blepsis.mjs` `SERVE_ACCEPTED`/`runCommand` — delivered contract (do not import).
- `.claude/skills/_shared/libraries/page-measure.test.ts`, `page-measure-full-id.test.ts`, `page-measure-lifecycle.test.ts`, `page-measure-runtime.test.ts` — fake-blepsis patterns, dead-link and real-dir scenarios.
- `.claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts` — case-context test to extend.
- `.claude/skills/test-verify/test/storefront-evidence.test.ts` + `scripts/run-site-capture.ts` + `kit/fixtures/storefront-capture/` — capture surface and shim site.
- `.claude/skills/_shared/libraries/browser-owner/index.mjs` — `browserEnvTags`, registry, reaper mechanism.
- `issues/chart/capture-session/forks/{spawn-cost,production-gain}.md` — locked mechanism list, Stopsol recipe (scratch copy + rewritten `.build-origin.json`/`.build-published.json` under a scratch `project/`), operator D1 O1.
- `issues/closed/capture-visit/single-visit/{plan.md,implementation/report.md}` — the proven base-vs-head capture recipe and normalization.

## Interfaces

No exported signature changes. `bcOk`, `bcTransient`, `launchIsolatedBrowser`, `closeBrowser`, `openCaseBrowser`, `closeCaseBrowser`, `openBlankTab`, `navigateTab`, `capturePage`, `measurePage`, `openPage`, `closePage`, `setViewport`, `evalOnPage`, `captureMenuOpen`, `captureScrolled`, `captureAnchor`, `measureHeaderFit`, `activateTab`, `probeTransform`, `launchStats`, `VIEWPORTS`, `BrowserUnavailableError`, `managedChromiumPath`, `realChromeBinary`, `preferRealChrome`, `resolveBrowserBinary` — all unchanged. Internal additions: `SERVE_OPS`, `getSession(runtimeDir, profileDir)`, `closeSession(runtimeDir)`, `retireSession(session, reason)`, and two result flags `viaSession`/`ambiguous`.

## Units and waves

Every wave holds one unit — the test commit must precede product code (locked rule), so the run is serial-solo and A implements both units itself.

### Wave 1 — U1: test surface (tests first, committed before product code)

Owns: `.claude/skills/_shared/libraries/page-measure.test.ts`, `page-measure-full-id.test.ts`, `page-measure-lifecycle.test.ts`, `.claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts`, `.claude/skills/test-verify/test/storefront-evidence.test.ts`.

Shared test resource: none (each test uses its own mkdtemp roots and fabricated runtimes; real-launch tests spawn their own browser).

Changes:

1. `page-measure.test.ts`:
   - Adapt `BLEPSIS_LOST_REPLY_STUB` to speak both transports (argv path logs op name and emits the cdp_timeout retryable envelope exactly as today; `serve` path logs `serve <args>` and replies the same envelope keyed to the request id). Same test name, same assertion (`eval` dispatched once → `bcOk` throws `blepsis eval failed`). Adapt its `invocations.log` reader to count first-token `eval`.
   - In `launch registers the real dir, pins the real profile and answers ops through the link`, replace `bcOk(link, ['list_tabs'])` with `bcOk(link, ['open_tab', 'about:blank'])` then `bcOk(link, ['stop', <target>])` — the session itself proves the pinned real profile; all other assertions unchanged (design: profile scenario moves off refused `list_tabs`).
   - Dead-link test unchanged (`list_tabs` stays one-shot; the check precedes either transport).
   - New `BLEPSIS_SERVE_STUB` template (D10) + `stubBin(root, plan)` helper.
   - New test `session requests on one runtime run concurrently and answer by id` (C4, C6): plan `{ 'navigate T1 u': {delay: 400}, 'eval T2 e': {delay: 20, stdout: 'OUT-2'} }`; `Promise.all([bcOk navigate, bcOk eval])` → eval resolves first (completion order observed), each caller gets its own stdout/stderr; `requests.log` shows one pid for both.
   - New test `a request that times out fails ambiguous, is never replayed, and its late reply is discarded` (C5): plan `{ 'eval slow': {delay: 31000}, 'eval ping': {delay: 50} }`; send `eval slow` plus pings at ~5 s intervals keeping the session productive; `eval slow` rejects once (`blepsis eval failed`), log shows one dispatch; after the 31 s mark `eval after` succeeds on the same pid (session survived; the late reply was discarded, not misdelivered).
   - New test `a silent or dead serve fails its pending once and the next op starts fresh` (C5 + C9's open_tab lost-session case): plan `{ '*': {drop: true} }` — `open_tab` rejects once (~30 s, ambiguous); `eval revived` resolves on a second serve pid. Then plan `{ 'open_tab about:blank': {die: true} }` in a second runtime — same once-fail, `eval ok` answers on pid 2. Asserts dispatch counts 1, pid change, no replay of `open_tab`.
   - New test `open_tab retries only a returned retryable envelope` (C5 bound + B F1): plan `{ 'eval blank': {status: 1, stdout: '', stderr: ''}, 'open_tab about:blank': {status: 1, stderr: '<retryable envelope json>'} }`; `bcOk eval blank` rejects after exactly 1 dispatch (returned empty failure is not retryable over a session); `bcOk open_tab` rejects after exactly 3 dispatches over ≥3 s (two 2 s waits) proving the returned-envelope retry path survives.
   - New test `a blepsis without serve fails the first op naming the install message` (C8): shim whose `serve` argv prints `unknown command: serve` and exits 2 (today's old-blepsis behavior); `bcOk open_tab` rejects with stderr containing `Install blepsis:`; shim log shows only the `serve` spawn — zero accepted-op one-shots.
   - New test `an owning process exits naturally with an open session` (C7): `spawnSync bun -e` child imports page-measure, calls `bcOk` once against the `ok` stub plan, returns without closing — child must exit 0 on its own (unref proof) and the stub's `requests.log` pid must be gone within the poll bound (EOF drain proof).

2. `page-measure-full-id.test.ts`: the short-target-id shim gains a `serve` branch answering `open_tab` with the canned `Opened new tab: ABCD1234  about:blank` stdout; assertions unchanged (`8f3ec8e`, `ABCD1234`).

3. `page-measure-lifecycle.test.ts`: new test `closeBrowser ends the blepsis serve session`: real launch, `openPage` to establish the session, collect serve pids by `/proc/<pid>/environ` `BLEPSIS_RUNTIME_DIR=<link>` scan (helper, strict token match incl. `serve` in cmdline), assert ≥1, `closeBrowser`, assert 0 remain. Reuses the file's existing ps/proc idiom.

4. `page-measure-case-browser.test.ts`: inside the existing isolation test, after `closeCaseBrowser(first)`, run `evalOnPage(browser, …)`/`openBlankTab` on the parent handle — assert it succeeds and the count of serve pids for `browser.runtimeDir` stays 1 (session survives case disposal; the parent and remaining case keep one transport).

5. `storefront-evidence.test.ts`: in `one page visit per route and width, extras folded into scroll-0 evidence`, replace the `/bin/sh` shim with the D11 dual-channel bun shim; keep every existing op-count assertion; add criterion-1 assertions: `procs.log` contains exactly one `serve` line, and every other line matches `^(--port \d+ list_tabs|stop)$`.

Doc checklist: no agent or human markdown doc is affected; only the `page-measure.mjs` file-header comment changes (D9).

### Wave 2 — U2: session transport in page-measure.mjs

Owns: `.claude/skills/_shared/libraries/page-measure.mjs`.

Shared test resource: runs U1's tests green.

Land before: none; lands after U1.

Changes per D1–D9: routing predicate, session registry + child lifecycle, id-matched reader, per-request deadline + silence watchdog (D4/D5), `viaSession`/`ambiguous` classification feeding `bcRetryable` (D6), old-blepsis named failure (D7), `closeSession` wired into `closeBrowser` and launch-failure catch (D8), header comment (D9).

## Done-criterion proofs

| # | Criterion | Observation (boundary, before→after, failure it catches) | Command | Size | Rerun trigger |
|---|-----------|--------------------------------------------------------|---------|------|---------------|
| 1 | No per-op blepsis process; one `serve` per runtime; only pin + bare `stop` one-shots | Storefront capture's own process stream via PATH shim: before ≈556 one-op spawns → after `procs.log` = {`serve`×1, `--port * list_tabs`, `stop`}. Catches per-op routing regressions the op log cannot see. | `bun test --timeout 300000 --test-name-pattern 'one page visit per route and width' ./.claude/skills/test-verify/test/storefront-evidence.test.ts` | minutes (one real capture) | transport or capture-path change |
| 2 | Fixture value equality, both card modes | `run-site-capture.ts` at base `c71f316ec` (detached worktree, `bun install --frozen-lockfile --backend=copyfile`) and head, default + `--no-card-measure`: every PNG `cmp`-identical, every measured JSON equal after dropping `timings` and normalizing `http://127.0.0.1:<port>`→`ORIGIN`. Catches behavioral drift the session could introduce. | `bun .claude/skills/test-verify/scripts/run-site-capture.ts --handoff <h> --out <dir>` ×4 + `cmp`/`bun -e` diff (commands recorded in report) | ~10–15 min | transport change; diff nonzero |
| 3 | Stopsol scratch copy: exit 0 both sides, identical file inventory, head wall < base wall | `cp -a` of `/home/ivan/Work/personal/Stopsol/website/dist` with `.build-origin.json` + scratch `project/.build-published.json` rewritten (`build_id session-transport-c3`, 34 HTML-derived routes) per the chart recipe; capture base then head back to back on this host. Catches capture-breaking regressions at production scale; records the gain. | same CLI ×2; `diff -r --brief` on the two `--out` dirs for inventory; wall times via `time`/`SECONDS`, recorded in report | ~15–30 min | transport change; rerun both captures together |
| 4 | Concurrent dispatch, per-id replies on one runtime | Fake serve: delayed navigate + quick eval on one session resolve in completion order with each caller's own `{status,stdout,stderr}`; one stub pid. Before: two separate one-shot processes. Catches lost id-matching or serialized dispatch. | `bun test --timeout 120000 --test-name-pattern 'concurrently and answer by id' ./.claude/skills/_shared/libraries/page-measure.test.ts` | seconds | session reader/registry change |
| 5 | 30 s bound, no replay of ambiguous, silence/exit retirement, fresh session after | Three fake-serve tests: timeout-with-late-reply (one dispatch, session kept by pings, late reply inert); silent/dead serve (pending fail once ~30 s, `open_tab` not replayed, next op lands on serve pid 2); retryable-envelope `open_tab` still 3 dispatches ≥3 s and returned-empty `eval` dispatches once (B F1). Catches replay-of-uncertain-op and dead-session leaks. | `bun test --timeout 120000 --test-name-pattern 'times out fails ambiguous|silent or dead serve|retries only a returned retryable' ./.claude/skills/_shared/libraries/page-measure.test.ts` | ~2 min (real 30 s deadlines, locked — no test-only timeout knob) | deadline/watchdog change |
| 6 | Captured per-request stdout/stderr; same `bcOk` error shape | The concurrency test returns distinct stdout/stderr per id; `bcOk` failures across T-tests throw `blepsis <op> failed: ...`. Catches inherited-stdio or envelope mangling. | same as criterion 4 command | seconds | reader/resolve change |
| 7 | Session closed on launch failure, closeBrowser, owner death; survives case close; never holds owner | Lifecycle test: serve pids present after openPage → 0 after closeBrowser. Owner-death test: `bun -e` child exits naturally (unref) and its serve pid disappears (EOF drain). Case test: ops on parent after `closeCaseBrowser` still served by pid unchanged. Catches session leaks and premature teardown. | `bun test --timeout 120000 --test-name-pattern 'blepsis serve session|owning process exits naturally' ./.claude/skills/_shared/libraries/` + `bun test --timeout 240000 --test-name-pattern 'invisible to the next case browser' ./.claude/skills/dev-render-satellite/test/` | ~4 min | session lifecycle change |
| 8 | Old blepsis → named failure with install message, no fallback | Shim answers `unknown command: serve` exit 2: first op throws carrying `Install blepsis:`; shim log shows only `serve` spawn (zero accepted-op one-shots). Catches silent fallback. | `bun test --timeout 120000 --test-name-pattern 'without serve' ./.claude/skills/_shared/libraries/page-measure.test.ts` | seconds | routing/failure-classification change |
| 9 | Every named fake-blepsis scenario holds over the session | Adapted tests green: lost-reply mutating op (once), open_tab lost-session (once), dead link names missing target without spawning, accepted ops through the link reach the real profile, full-id ops without pages.json, launch/close runtime logging, short-id refusal naming 8f3ec8e, op-counts per route/width. Catches scenario regressions under the new transport. | `bun test --timeout 300000 ./.claude/skills/_shared/libraries/page-measure.test.ts ./.claude/skills/_shared/libraries/page-measure-full-id.test.ts ./.claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts` + criterion-1 command | ~5 min | any transport or fake change |

## Criterion tests written this pass

Each new test was run red at base through `akrogon run-check`; adapted (must-stay-green) tests are listed with their green proof at base.

| Criterion | Test | Red at base — observed failure |
|---|---|---|
| 1 (+9 op-counts) | `one page visit per route and width, extras folded into scroll-0 evidence` (extended) | `check st-c1-storefront-red: 1` — Expected 1 `serve` line, Received 0 in procs.log; all 11 prior op-count/capture assertions green |
| 4+6 | `session requests on one runtime run concurrently and answer by id` | `check st-c4-concurrent-red: 1` — completion order `[navigate, eval]` (two one-shot processes), not `[eval, navigate]` |
| 5 | `a request that times out fails ambiguous, is never replayed, and its late reply is discarded` | `check st-c5-timeout-red: 1` — slow op resolved instantly (argv path ignores `delay`); Expected not "resolved" |
| 5+9 | `a silent or dead serve fails its pending once and the next op starts fresh` | `check st-c5-dead-red: 1` — `open_tab` resolved instead of rejecting (argv stub exits 0) |
| 5 | `open_tab retries only a returned retryable envelope over a session` | `check st-c5-retry-red: 1` — ENOENT requests.log; base retried via argv spawn.log path (retry behavior itself worked) |
| 7 | `closeBrowser ends the blepsis serve session` | `check st-c7-closebrowser-red: 1` — Expected ≥1 serve pid, Received 0 (real launch, session never formed) |
| 7 | `state set in one case browser is invisible to the next case browser` (extended) | `check st-c7-case-red: 1` — Expected 1 serve pid, Received 0 (isolation assertions all green) |
| 7 | `an owning process exits naturally with an open session` | `check st-c7-owner-exit-red: 1` — ENOENT requests.log; child exited status 0 (one-shot op, no session) |
| 8 | `a blepsis without serve fails the first op naming the install message` | `check st-c8-no-serve-red: 1` — `blepsis open_tab failed: unknown command: open_tab` — fell back to a per-op spawn instead of the named install failure |

Adapted tests green at base (fakes speak both transports):

- `check st-adapted-green: 0` — `bcOk does not replay a mutating op whose reply was lost post-dispatch`, `bcOk resolves non-zero without spawning on a dead runtime link`
- `check st-shortid-green: 0` — `openBlankTab refuses a short target id naming blepsis 8f3ec8e`
- `check st-profile-green: 0` — `launch registers the real dir, pins the real profile and answers ops through the link` (now through `open_tab`/`stop <target>`)
- `check st-fullid-green: 0` — `full-id ops run without pages.json`, `launch and close log the runtime dir to stderr`

Untouched regression cover: `page-measure-runtime.test.ts` (mint/sweep/launch-failure), `page-measure-lifecycle.test.ts` existing cases, browser-owner tests — they run real browsers and need no fake changes.

## Verification

- `akrogon run-check --name <label>` wraps every retained command output per the check-citation rule.
- Deliberate breaks (standing design + B A2): flip the routing predicate to one-shot-always → criterion-1 test must fail on `procs.log` while op counts stay green; make a session reply echo the wrong id → criterion-4 test fails; drop `viaSession` from timeout results → retry-count assertions fail. Each break shown once, then reverted.
- `checks.cheap` (configured) once after product lands.
- Criteria 2/3 runs are sequential (shared host CPU; base runs in a detached worktree at `c71f316ec` with deps installed; outputs kept under `/tmp/session-transport-*` and paths recorded in `implementation/report.md`).

## Risks

- R1: Forgetting any unref (child, three pipes, watchdog) leaves the owner hanging — covered by the natural-exit test (D2, U1.1).
- R2: Lone-silent-request deadline vs silence-window race — resolved by the shared `silenceExceeded` check inside the per-request timer (D4/D5, B F2), proven by the silent-serve test asserting a fresh pid.
- R3: `browserEnvTags` on the serve child means owner death kills it mid-drain — acceptable: the dead caller cannot consume the answer; drift risk none because a killed request's caller is gone (B F3).
- R4: 30 s real deadlines make the new boundary tests slow (~2 min total) — locked bound; no configurable timeout (B A2).
- R5: The dual-channel shim must stream, not buffer, or `navigate` deadlocks — pump-per-chunk implementation (D11); the test itself deadlocks visibly if wrong.
- R6: Criterion 3's wall-time comparison shares the host CPU — locked as back-to-back same-host measurement; a slower head is unresolved evidence, not a pass (B A5).
