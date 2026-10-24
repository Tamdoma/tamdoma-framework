# Position A: session-transport

## Recommendation

Keep `bc()` as the single entry point and add one lazy `blepsis serve` child per canonical runtime dir inside it. `bc()` keeps today's shape `{status, stdout, stderr, ...flags}` so `bcOk`, `bcTransient`, `bcRetryable` and every caller are untouched. The only semantics that change inside `bc()`: accepted ops write one NDJSON line to a shared session child and resolve on the matching response id; one-shot ops keep the per-call spawn verbatim. Failure ambiguity is a new result flag `ambiguous: true`, the single input `bcTransient` needs to honor today's rule set over a transport where a lost answer cannot prove the op never ran.

## Concrete changes

### page-measure.mjs

1. **Routing predicate** at top of `bc()`, after the existing dead-link `realpathSync` check (unchanged, still the first failure surface): `goesToSession = SERVE_OPS.has(args[0]) && !(args[0] === 'stop' && args.length !== 2)` where `SERVE_OPS` mirrors blepsis's accepted set (`open_tab, navigate, eval, press_key, click, click_xy, scroll, screenshot, reload, set_viewport, emulate_media, set_script_enabled` plus `stop` with exactly one target). Everything else (`--port` pins, `list_tabs`, `new_tab`, bare `stop`, any future op) takes the existing spawn block unchanged. `TRANSIENT_RETRY_OPS` stays as written: `open_tab`/`navigate` retry only on a returned retryable envelope; `list_tabs`/`new_tab` still reach `bcTransient` through the one-shot path.

2. **Session registry**: `sessions = new Map()` keyed by `realpathSync(runtimeDir)` (the link's target, not the link, so aliases share one session). A session record holds `{ child, pending: Map<id, {args, resolve, timer}>, lastActivity, watchdog, dead }`. Sessions start lazily inside `bc()` on the first accepted op after the dead-link check; tests calling `bcOk`/`openBlankTab` on fabricated runtimes work unchanged because mint/launch are not required to register a key.

3. **Session child**: `spawn('blepsis', ['serve'], { env: {...process.env, BLEPSIS_RUNTIME_DIR: runtimeDir, BLEPSIS_QUIET: '1', CDP_PROFILE_DIR: profileDir } })` — same env as today's one-shot, computed once at session start (one runtime = one profile). `child.unref()` plus `child.stdin.unref()`, `child.stdout.unref()`, `child.stderr.unref()` and `watchdog.unref()` so an open session never keeps the owner alive (criterion 7's ownable-process half; the other half is free: owner death closes the pipes, serve exits 0 on stdin end per the merged serve-session contract).

4. **Reader**: line-buffer `child.stdout`, `JSON.parse` each line; a parseable line with an `id` present in `pending` resolves `{status, stdout, stderr}`; anything else (malformed line, unknown id, a timed-out request's late reply — the id was already deleted) is discarded, which is exactly criterion 5's "late reply is discarded." `child.stderr` accumulates a bounded tail (STDERR_TAIL_BYTES) for diagnostics. Any stdout data bumps `lastActivity`.

5. **Per-request timeout**: each pending entry arms `setTimeout(OP_TIMEOUT_MS)`; on expiry it deletes the id and resolves `{status: 1, stdout: '', stderr: 'blepsis serve: no response within ' + OP_TIMEOUT_MS + ' ms: ' + args.join(' '), ambiguous: true}`. No replay, no kill — the session keeps serving other requests.

6. **Silence watchdog**: `setInterval` (unref'd) that kills the child when `pending.size > 0 && Date.now() - lastActivity > OP_TIMEOUT_MS`, and also clears on `child 'exit'/'close'`. Session death resolves every pending entry once as `{status: 1, stdout: '', stderr: 'blepsis serve process ' + <died|silent> + tail, ambiguous: true}` and deletes the registry entry, so the next `bc()` accepted op starts a fresh session. `open_tab`/`navigate` get no exemption: ambiguous results bypass `bcTransient`.

7. **Old-blepsis detection** (criterion 8): when the child exits having answered zero requests and its stderr tail contains `unknown command` (status 2 path of a serve-less CLI), pending requests resolve non-ambiguous (`ambiguous` is false — the ops provably never ran) with `serve` + the tail + `BLEPSIS_INSTALL` in stderr, so `bcOk` throws `blepsis <op> failed: ... Install blepsis: ...`. A spawn `error` event (blepsis absent from PATH) keeps today's `{spawnError: true}` + install message. No fallback spawn either way.

8. **`bcTransient`**: unchanged shape; the loop condition gains `!r.ambiguous`, keeping 30 s per attempt, today's retry count, and the 2 s waits applying only to a returned retryable envelope. `bcRetryable` untouched — session answers still carry the same JSON envelope lines in `stderr`, so a real `retryable: true` blepsis result still retries.

9. **`closeBrowser`**: `await closeSession(browser.runtimeDir)` first (end stdin, bounded await of exit — serve drains pending then exits 0; bounded by the pending requests' own 30 s timers), then the existing one-shot `bc(['stop'])` and `stopBrowser(child)`, then `removeBrowserRuntime`. `launchIsolatedBrowser`'s catch adds `await closeSession(runtime.link)` before `removeBrowserRuntime` per design (today unreachable — no op runs before launch succeeds — but the path exists if a session ever starts mid-launch). `openCaseBrowser`/`closeCaseBrowser` untouched: the case handle shares `runtimeDir`, so the session survives case disposal.

### Tests

10. **page-measure.test.ts**: adapt `BLEPSIS_LOST_REPLY_STUB` to a bun script that handles `serve` on stdin — per request it logs `args.join(' ')` to `invocations.log` and replies `{id, status:1, stdout:'', stderr:<cdp_timeout retryable envelope>}`; non-serve argv runs pass to the same per-op behavior. Same test name, same expectation (`eval` logged once, `bcOk` throws `blepsis eval failed`). In "launch registers the real dir...", replace `bcOk(link, ['list_tabs'])` with an accepted op pair (`open_tab` then `stop <target>`) so the session itself proves the pinned real profile; assertions unchanged. Keep the dead-link test verbatim (`list_tabs` stays one-shot so it still exercises the pre-session dead-link return).

11. **New fake-serve stub** shared by the new boundary tests (bun script under the same bin-dir pattern, modes via env): `ok` echoes `{id,0,stdout,stderr:''}`; `delay_ms` per request id for concurrency proof; `drop` never replies to a marked request; `die` exits the child after receiving a marked request. Cases: (a) delayed request + quick request on one session → quick resolves first, each gets its own status/stdout/stderr (criterion 4); (b) dropped request → ambiguous failure once, late reply discarded, sibling ops still answered (criterion 5 first clause); (c) `die` mid-`open_tab` → ambiguous, no replay, next op spawns a second `serve` (criterion 5 second clause + criterion 9's open_tab lost-session scenario); (d) silent-after-first → watchdog kill within bounds, all pending fail ambiguous, fresh session after (criterion 5 silence rule).

12. **page-measure-full-id.test.ts**: the short-target-id shim gains a `serve` branch answering `open_tab` with `Opened new tab: ABCD1234 ...` on the request's `stdout`; assertions (stderr names `8f3ec8e` and `ABCD1234`) stay identical.

13. **storefront-evidence.test.ts**: the existing `one page visit per route and width` PATH shim becomes a small bun executable logging two channels — every spawn (`process` log: `serve`, `--port <n> list_tabs`, `stop`) and, for `serve`, every request's args (`op` log: `open_tab ...`, `navigate ...`) — while piping stdin through to the real `blepsis serve` unchanged (a ~15-line passthrough, not a second process tree). The same capture then proves criterion 1 (process log: one `serve` per runtime dir; only other spawns are the pin and bare `stop`) and criterion 9 (op counts from the op log). The profile scenario's move off `list_tabs` is in page-measure.test.ts (item 10), matching design's note.

14. **page-measure-case-browser.test.ts**: no test-code change needed — it asserts parent/case isolation; add one line after `closeCaseBrowser` in existing test only if the wave owner prefers explicit proof the session survives (optional; the criterion is already exercised because the parent's remaining ops succeed). Leave as is unless review asks.

15. **page-measure-lifecycle.test.ts, page-measure-runtime.test.ts, browser-owner tests**: unchanged — they launch real browsers and use accepted ops through public helpers; the session is transparent to them and their assertions stand as criterion 7/9 regression cover.

16. **Owner-death proof** (criterion 7): a spawned `bun -e` child that opens one op against the fake `ok` session and then exits without closing — parent asserts the `serve` pid dies (stdin EOF → exit 0) and the child itself exited promptly (proves unref). Likewise a `closeBrowser`-over-real-launch run asserts no `blepsis serve` process outlives the runtime (ps/argv grep, matching the file's existing `ps` idiom).

### Base-vs-head captures

17. Criteria 2 and 3 reuse single-visit's proven recipe: detached worktree at base SHA + `bun install --frozen-lockfile --backend=copyfile`, same normalization (drop `timings`, `127.0.0.1:<port>` → `ORIGIN`), `cmp` per PNG, field-by-field JSON. Criterion 3 drops value comparison per operator D1 O1: scratch-copy Stopsol run at base and head, exit 0, every route/width/file in both, head wall < base wall, both recorded in the report.

## Risks

- R1: **Session env is fixed at spawn.** If two runtime links resolved to one real dir with different `CDP_PROFILE_DIR` needs they would share one env; in practice one profile dir derives from the realpath'd runtime, so this cannot diverge. Registry keyed on realpath makes the sharing explicit.
- R2: **`child.unref()` footgun.** Forgetting any of the four unref calls (child, stdin, stdout, stderr) or the watchdog unref makes the owning process hang at exit. The owner-death/exit-promptness test (item 16) is the guard.
- R3: **30 s request timeout vs slow real ops.** `navigate` waits for load; today's per-spawn cap is the same 30 s, so bounds are preserved, not tightened. The watchdog shares the bound but measures silence across all requests, so one slow op in a busy session cannot trip it.
- R4: **Ambiguous-result stderr text** must not accidentally contain a `{...retryable:true...}` JSON line (would re-enter retry). Synthesized messages are plain text; test (b)/(c) assert single dispatch via the stub's request log.
- R5: **Shim passthrough fidelity.** The storefront shim must forward serve stdin unchanged and unbuffered; a buffered tee would deadlock `navigate`. Implemented as a stream pump, not read-all-then-write.
- R6: **Wall-time criterion 3** compares runs sharing one CPU; ordered base-then-head back to back, both recorded, head < base is the locked observation — no value comparison, so Stopsol's run-to-run PNG drift is out of scope by operator D1 O1.
- R7: **Concurrent `bc()` map-by-id** is the new correctness surface (one shared child vs today's process-per-call); test (a) is the proof; serve's own contract guarantees completion-order replies with ids.
- R8: **Old-blepsis misdetection** if a real serve exits before any response for another reason; keyed additionally on the `unknown command` tail so a crash without that signature still reports ambiguous rather than a false install hint.

## Simpler alternative

Keep per-op spawn but add a response-id protocol: rejected — per-op spawn is the cost the leaf exists to remove (chart measured ~40% of run time). A second alternative, `spawn`/`exec` per request over an already-running serve via a fifo: rejected — serve's contract is exactly NDJSON-over-stdio, and a fifo reintroduces per-op process cost. The registry design is the smallest change consistent with `bc()` receiving only a runtime dir.

## Acceptance evidence

| Criterion | Observation proving it |
|---|---|
| 1 | `process` log from the shimmed fixture capture: `serve` once per runtime dir; remaining entries only `--port * list_tabs` and bare `stop`. Before: ~hundreds of one-op spawns. |
| 2 | `cmp` PNGs + normalized JSON diff, base vs head, both card modes on the fixture. |
| 3 | Scratch-Stopsol capture exit 0 at base and head, identical route/width/file inventory, recorded wall times with head < base, back to back on this host. |
| 4 | Fake serve: delayed first request vs quick second → quick resolves first, each caller's own `{status,stdout,stderr}`. |
| 5 | Timed-out request: ambiguous once, logged dispatch count stays 1, sibling requests unaffected, late reply dropped; killed/silent session fails all pending ambiguous and next op runs on serve process #2. |
| 6 | Per-request stdout/stderr are response fields (stub variants assert distinct captured values); `bcOk` still throws `blepsis <op> failed: ...`. |
| 7 | `closeBrowser` leaves zero `blepsis serve` processes for the runtime (ps grep); owner-exit child test proves the session neither survives nor delays process exit. |
| 8 | Shim whose `serve` exits 2 with `unknown command: serve` → first op throws naming the install message; no second spawn logged. |
| 9 | Named adapted scenarios listed in Concrete changes 10–15; every existing assertion text kept where the scenario is unchanged. |

Units will be serial-solo: one file owns the transport, the test files depend on its behavior, so waves collapse to one unit each (per the plan's own rule, A implements).
