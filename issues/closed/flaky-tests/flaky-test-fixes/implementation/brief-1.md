# Brief 1 — W1-U1 Playback lane (plan D1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/flaky-test-fixes-u1`

## 1. Goal

Fix the playback-probe flake class recorded across 6 runs: `Timeout: Runtime.evaluate` (15 s CDP cap exceeded by in-page `setTimeout` polls under hidden-tab timer throttling) and `click did not pause the video`. Plan decision **D1**.

## 2. Acceptance criteria

1. No in-page `setTimeout`-driven polling remains anywhere a `Runtime.evaluate` call waits on it: `POLL_HELPER` in `motion-probe.mjs` yields via `MessageChannel` (tasks are not timer-throttled); the helper's `{ hit, wait_ms, state }` contract and the `wait_ms` accounting (elapsed wall clock, not tick count) are unchanged.
2. `playback-probe.test.ts` `pagePoll` no longer embeds an in-page `while` loop; it drives repeated short `evalOnPage` condition evaluations + `activateTab` from Node with a wall-clock deadline (existing `waitForState` in `playback-probe.mjs` is the pattern).
3. Both click sites verify the outcome instead of trusting one click: test-side click polls `v.paused === true`, re-evaluates `TOGGLE_POINT_EXPR` and clicks again on miss (≤2 retries); `probeBackground`'s click→`waitForState(paused)` gets the same bounded re-click.
4. `page-measure.mjs` `launchBrowser` retries launch once when the diagnostics match the transient class (`exited <n> during launch`, `timeout after <ms> waiting for DevToolsActivePort`) before reporting `BrowserUnavailableError`; a persistent failure still throws after the second attempt.
5. `bun run test:playback-probe` passes, and `bun test ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts` stays green (retry must not change the persistent-failure contract).

## 3. Read-first

- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs` (click flow, `waitForState`, `TOGGLE_POINT_EXPR`, `probeBackground` ~line 535)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` (`pagePoll` at file end; in-page `while` at ~line 127 whose comment already names the throttling window)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` (`POLL_HELPER` ~line 51, every `__ppPoll` consumer)
- `.claude/skills/_shared/libraries/page-measure.mjs` (`launchBrowser`, `LAUNCH_TIMEOUT_MS`, `launchIsolatedBrowser`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Evidence logs (do not copy patterns from them, they are the failure record): `/home/ivan/Work/infra/tamdoma/framework/issues/closed/merge-flow/motion-probe-lane/implementation/logs-r2/core-before-2.invalid-1.log` (`Runtime.evaluate` timeout), `core-after-1.invalid-1.log` (click miss).

## 4. Change list and interfaces

Files this unit owns (no other unit touches them):
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` — `POLL_HELPER` body only: `MessageChannel` post loop; keep the same exported string shape and per-tick `wait_ms` semantics. All `__ppPoll` call sites inherit the fix.
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs` — bounded click retry inside `probeBackground` (or a small shared helper used there); `PAUSE_PERSIST_EXPR` stays as-is (it inherits the helper fix).
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` — `pagePoll` to Node-side loop; click→pause-verified retry; `waitForPlayback` and asserts unchanged. **This is an existing test file: you may edit it because plan D1 mandates the Node-side poll conversion; keep every assertion's observable contract (same timeouts, same `hit` shape).**
- `.claude/skills/_shared/libraries/page-measure.mjs` — single bounded relaunch inside `launchBrowser` on the transient diagnostic class; signature and diagnostics output unchanged.

Interfaces kept: `runPlaybackProbe` record fields; `pollFor(fn, timeoutMs)` shape; `launchIsolatedBrowser` signature; `BrowserUnavailableError` on persistent failure.

Shared resource: Chrome/browser via page-measure + blepsis — this unit owns it exclusively in wave 1.

## 5. Do-not

- Do not edit any other test file (workers write no tests; playback-probe.test.ts is the sole plan-mandated exception above — return a mismatch if its expectations turn out wrong).
- Do not raise `LAUNCH_TIMEOUT_MS` or CDP `TIMEOUT` constants (plan D2/D3 own measured raises; launch retry is the sanctioned fix here).
- Do not touch `blepsis` (`~/.pi/agent/skills/blepsis/`) — it is a separate repo; all fixes live in this checkout.
- Do not change `PAUSE_PERSIST_EXPR`'s measured window or `TOGGLE_POINT_EXPR` semantics.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `motion-probe.mjs`: swap `POLL_HELPER`'s `setTimeout` yield for a `MessageChannel` yield (`const c = new MessageChannel(); const p = new Promise(r => { c.port1.onmessage = r; }); c.port2.postMessage(0); await p;` shape inside the loop). Verify `wait_ms` still measures wall time.
2. `playback-probe.test.ts`: rewrite `pagePoll(cond, scroll)` as a Node loop: `activateTab` → `evalOnPage` with the existing instant-condition expression → sleep ~150–250 ms Node-side → repeat until hit or the existing deadline. Run the test file's own cases green.
3. `playback-probe.mjs`: after `click_xy`, wait for `v.paused` via `waitForState`; on miss, re-eval `TOGGLE_POINT_EXPR`, re-click, re-wait (≤2 retries). If the IO already exited (pause observed) do not re-click.
4. Test-side click: same verify-and-retry around the existing `click_xy`.
5. `page-measure.mjs`: wrap the launch sequence so a `launchBrowser` result matching the transient diagnostics retries once; emit the same diagnostics on the final failure.
6. Run `bun test ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts` — must stay green.
7. Run `bun run test:playback-probe` (one lane; 150 s per-test timeout is the suite floor, not a raise).

Advisory size: ~4 files, under ~60 turns.

## 7. Commands

Resolved changed-test command (from the worktree root, `AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9`):

```bash
AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9 akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run test:changed'"'"''
```

Plus the unit's own lane: `bun run test:playback-probe`.

## 8. Done-when / report

All acceptance criteria pass; `test:changed` selects and passes the playback-probe lane; commit(s) carry `Test-Change:` trailers for `playback-probe.test.ts` (citing: plan D1, converted in-page poll to Node-side loop and click-verify retry; no expectation weakened). Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
