# Plan: satellite-test-waits

Cut real waits from three satellite test surfaces by adding one optional bound seam in each of two libraries, injecting short bounds into the tests that prove the logic around them, sharing one read-only font fixture build per file, and asserting every shortened default by value.

## Read-first

- `.claude/skills/_shared/libraries/page-measure.mjs` — `OP_TIMEOUT_MS` (line 29) feeds the one-shot `bc` kill timer, session request timers, the session silence watchdog/retire check, `closeSession` grace, and CDP call timers; `LAUNCH_TIMEOUT_MS` (line 30) bounds `launchBrowser`'s DevToolsActivePort wait.
- `.claude/skills/_shared/libraries/page-measure.d.mts` — exported signatures the seam adds options to.
- `.claude/skills/_shared/libraries/page-measure.test.ts` — "a request that times out…" (~line 958) and "a silent or dead serve…" (~line 1005), plus the new default-bounds test at the top.
- `.claude/skills/_shared/libraries/page-measure-runtime.test.ts` — "launch failure cleans both link and runtime dir" (~line 107).
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `DILUTOR_TIMEOUT_MS` (~line 1093) inside `fetchDilutorOnce`'s `AbortSignal.timeout`, threaded from `checkDilutorLiveness` ← `runNamedCheck` ← `runPerSite`/`runPerSiteStrict`.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — dilutor server (`/hang`, ~line 166) and the `/hang` case "dilutor liveness timeout retries once then halts dead" (~line 4047); `--only` filter at ~line 145.
- `.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts` — five `fontFixtureSite` builds now replaced by one `beforeAll` build.
- `.claude/workspaces/seo/satellite-network/test/chain-font-fixture.ts` — `fontFixtureSite(mutate)`; shared caller passes `() => {}`.
- `docs/reference-index.md` — grounding index; `learnings/LESSONS.md` — no lesson applies (no fixture clock, no cross-repo publish, no stash worktrees).

## Decisions

- D1: `page-measure.mjs` exports `OP_TIMEOUT_MS` (30000) and `LAUNCH_TIMEOUT_MS` (15000). An optional operation bound reaches every `OP_TIMEOUT_MS` wait: `bcOk(runtimeDir, args, opts?: { opTimeoutMs?: number })` → `bcTransient`/`bc` → the one-shot kill timer, or `bcSession` where a new session pins `session.opTimeoutMs` for the watchdog and closeSession's race and each request takes its own `opts` bound (falling back to the session's). `launchIsolatedBrowser(opts?: { launchTimeoutMs?: number })` bounds the DevToolsActivePort wait in `launchBrowser`. `cdpBrowser`/`cdpBrowserSession` timers keep `OP_TIMEOUT_MS`; no existing call site changes. `.d.mts` declares both options and both constants.
- D2: `audit-core.ts` exports `DILUTOR_TIMEOUT_MS` (20000). `runPerSite(handoff, opts?: AuditProbeOptions)` and `runNamedCheck(checkId, handoff, opts?)` accept `{ dilutorTimeoutMs?: number }` and thread it to `fetchDilutorOnce`'s `AbortSignal.timeout`. Only the `/hang` fixture case passes it. Shape verified end-to-end at plan time against a temporary seam implementation (seamed greens below), then discarded; implement re-creates it.
- D3: "a request that times out…" injects `opTimeoutMs: 4000` and scales every stub delay from `bound` (slow = bound+1000, across = 1000, pings every bound/4), asserts `elapsed >= bound-500` and `< bound+4000`. "a silent or dead serve…" injects `opTimeoutMs: 3000` on the silent leg only and asserts `elapsed < 15000`; the dead leg is instant and keeps default calls. Bound values are inside each test, not shared constants — the real defaults keep their own check.
- D4: "launch failure cleans both link and runtime dir" injects `launchTimeoutMs: 2000`; the sleeper becomes `sleep 5 </dev/null >/dev/null 2>&1` so it outlives each bounded attempt while its stderr pipe still closes on kill (a foreground `sleep 20` held the pipe open ~20 s per attempt — verified in a scratch spawn probe). The child asserts the final diagnostic names `timeout after 2000 ms`; the fault path changes from `exited` to `timeout`, both transient, so the retry and cleanup assertions it guards are unchanged.
- D5: the `/hang` fixture case injects `dilutorTimeoutMs: 250` via `runPerSite`'s second argument and asserts `elapsed < 15000` plus the same `reason === 'timeout' && attempts === 2` halt evidence. The dilutor server comment now says "the probe bound each case injects" (no other case needs one).
- D6: `chain-capture-private-browser.test.ts` builds the font fixture once in `beforeAll` (`healthy = await fontFixtureSite(() => {})`), removed by `afterAll`. Every consumer is read-only: `packageDirWithUnusedFont` `cpSync`s the package to scratch before mutating, `servedDist`/`gateServer` only read the dist tree, and `assertSiteFonts`/`chromeVersion` write nothing under `siteRoot`. Per-test `healthy.cleanup()` calls removed.
- D7: default-value assertions — `page-measure.test.ts` adds "page-measure keeps its real operation and launch default bounds" (`pageMeasure.OP_TIMEOUT_MS === 30000`, `pageMeasure.LAUNCH_TIMEOUT_MS === 15000`); `dilutor-liveness.test.ts` adds "check-dilutor-liveness keeps its real probe default bound" via `await import` so a missing export fails that test alone, not the file's other 23 tests (verified: a top-level named import crashed the whole file — see `plan-defaults-unseamed-red`).
- D8: serial-solo. Three units exist but criterion 4 gates leaf wall-clock times measured solo; parallel workers racing browser launches and timing runs corrupt the evidence. A implements all units directly.

Design vs brief conflicts: none. No `Open for the plan:` questions in the design. The brief's "optional operation bound in page-measure.mjs and page-measure.d.mts" is read as one seam covering both the op-bound and launch-bound waits (each a named export default), since the launch-failure test's wait is the launch bound.

## Credentials

`readiness.yaml` `inputs`/`produces`/`grants` all empty; `akrogon status satellite-test-waits` shows `env_names: []` and no `Missing:` lines. No credential blockers. The one readiness `proofs[]` entry (per-script `Done in` and per-test time lines in verify logs) is read-only and only names where later arithmetic reads times.

## Conditions checked against decisions

- C1 (changed test still fails its fault) vs D3: red run `plan-pm-session-timeout-fault-red` — temp fault `session.pending.get([...keys()][0])` (replies resolve the wrong pending request) failed "a request that times out…" at 4.0 s on `expect(slowResult).not.toBe("resolved")` (first ping's reply was misdelivered to `slow`). Temp fault `session.pending.delete(msg.id)` in the watchdog retire branch (silent sessions never retire) hangs past the 90 s test timeout — the slower proof, so the misdelivery fault is the recorded one; implement may use either.
- C1 vs D3 (silent leg): red run `plan-pm-silent-fault-red` — temp fault `retireSession` resolves pending `{status:0,'SERVED'}` (failed-once broken) failed the test at 3.0 s on `rejects.toThrow(/blepsis open_tab failed/)` in the dead leg.
- C1 vs D4: red run `plan-pm-runtime-launch-fail-fault-red` — temp fault skipping `removeBrowserRuntime` in `launchIsolatedBrowser`'s catch failed the child assert `link survives launch failure` (reported as `result.status` nonzero) at 10.0 s.
- C1 vs D5: red run `plan-dilutor-timeout-fault-red` — temp fault `dilutorRetryable` returning false for `timeout` failed the case with `condition failed: timeout retried once`.
- C1 vs D6: pure read-only setup sharing — suite-cuts Q2 requires no red. Seamed green `plan-private-browser-shared-seamed` (93.6 s) proves no consumer mutates the shared fixture.
- C2 (default keeps a value check; other callers unchanged) vs D1/D2: unseamed reds `plan-defaults-unseamed-red` (page-measure: `Expected 30000, Received undefined`) and `plan-dilutor-default-unseamed-red2` (`Expected 20000, Received undefined`) prove the new tests catch a missing/wrong default export. "Every other caller unchanged" is a diff property: the leaf touches no caller — implement's `git diff` and a `grep -n "opTimeoutMs\|launchTimeoutMs\|dilutorTimeoutMs" --include="*.ts" --include="*.mjs" -r .claude/` returning only test files plus the two libraries prove it.
- C3 (built once, solo green) vs D6: green solo run `plan-private-browser-solo-after` (843 ms, shared fixture via beforeAll) proves a filtered test stands alone; `grep -c "fontFixtureSite("` = 1 (the `beforeAll` call) proves one build site.
- C4 (times drop) vs D3/D4/D5/D6: baselines measured at plan on this worktree (see Recorded output); the injected-bound assertions in each changed test (`< bound+4000`, `< 15000`, `/timeout after 2000 ms/`, `< 15000`) fail if the bound never reaches the product — unseamed reds `plan-pm-session-timeout-unseamed-red` (5.0 s, wrong reason), `plan-pm-silent-unseamed-red` (30.0 s), `plan-pm-runtime-launch-fail-unseamed-red` (19.3 s on `/timeout after 2000 ms/`), `plan-dilutor-timeout-unseamed-red` (40.9 s on `injected probe bound applied`).
- New-test reds (missing behavior): the two default tests fail without the exports (above); each changed test fails without the seam (above) or against its fault (above) — seamed greens `plan-pm-session-timeout-seamed` (5.3 s), `plan-pm-silent-dead-seamed` (3.0 s), `plan-pm-runtime-launch-fail-seamed3` (10.0 s), `plan-dilutor-timeout-seamed` (0.9 s) confirm the new shapes pass once the seam exists.

## Waves

Serial-solo (D8): A implements all three units itself, no workers.

- U1: `.claude/skills/_shared/libraries/page-measure.mjs`, `.claude/skills/_shared/libraries/page-measure.d.mts`, `.claude/skills/_shared/libraries/page-measure.test.ts`, `.claude/skills/_shared/libraries/page-measure-runtime.test.ts`.
- U2: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`.
- U3: `.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts`.

No shared live resource; the serial order protects the solo timing measurements, not data.

### Docs checklist

- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` — not affected: it says "a timeout per attempt" without a value; the exported default and optional param change no wording.
- `.claude/skills/test-audit-satellite-network/SKILL.md` — not affected: no bound values named.
- `docs/reference-index.md` — not affected: no per-library bound documentation exists.
- `.claude/skills/_shared/libraries/` — `page-measure` has no SKILL.md; its `.d.mts` is the surface doc and is in U1.
- No other doc in the index describes these waits or constants: no doc affected.

## Criterion proofs

- C1 (each changed test still fails its fault; report lists behavior kept): the four fault reds above, re-run by implement against the real diff (recipes named there) and recorded in `implementation/report.md` per changed test. Boundary: real `bcOk`/`bcSession` stub serve for the two session tests, real `launchIsolatedBrowser` child for the runtime test, real `runPerSite` for the `/hang` case. Size: seconds–minutes. Rerun trigger: any edit to those tests or the two libraries.
- C2 (default keeps a value check; other callers run default): `bun test ./.claude/skills/_shared/libraries/page-measure.test.ts -t "default bounds"` and `bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts -t "default bound"` (new tests, red at plan without the exports); plus `bun run test:audit-satellite-network` green for every other caller, plus the zero-caller `grep` for `opTimeoutMs|launchTimeoutMs|dilutorTimeoutMs` outside test files and the two libraries. Boundary: the exported constants themselves. Failure caught: a changed default value or an accidental call-site adoption. Size: seconds (defaults) / minutes (script). Rerun trigger: edits to the bound constants or the threaded signatures.
- C3 (one build per file; solo tests green): `grep -c "fontFixtureSite(" .claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts` = 1 plus the file run `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts` green and a solo `-t` run per test green. Boundary: the test file itself. Size: minutes. Rerun trigger: edits to the file or `chain-font-fixture.ts`.
- C4 (times drop; recorded): solo commands in this worktree — `bun test ./.claude/skills/_shared/libraries/page-measure.test.ts -t "a request that times out"`, same file `-t "silent or dead serve"`, `bun test ./.claude/skills/_shared/libraries/page-measure-runtime.test.ts -t "launch failure cleans"`, `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "dilutor liveness timeout"`, `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts`, `time bun run test:audit-satellite-network`, `time bun run test:satellite-network`, and a `bun -e` `fontFixtureSite` build probe. Before (measured at plan, this worktree): session-timeout 34.4 s, silent/dead 30.1 s, launch-failure 31.1 s, /hang solo 40.7 s, private-browser file 99.9 s (font build ~0.27 s, ~0.3% of file time), `test:audit-satellite-network` 5m31s (bun total 240.3 s for the 24 files), `test:satellite-network` 5m37s (337.3 s). After: implement reruns the identical commands; the report records both sets. Size: hours total wall clock across plan+implement. Rerun trigger: any further wait change in these files.
- Structural-work-removed gate (suite-cuts Q6): the narrowest measure is each changed test's own bun-printed `[ms]` time plus the `/hang` `--only` wall time; recorded above, re-measured after.

## Commit

Tests land on the leaf branch before product code, with `Test-Change:` trailers:

```text
Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts
Test-Change: .claude/skills/_shared/libraries/page-measure-runtime.test.ts
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts
Test-Change: .claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts
Test-Change: .claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts
```

## Recorded output

Check logs under `implementation/check-plan-*.log` in the leaf folder: baselines `plan-dilutor-timeout-solo-before` (40.7 s), `plan-pm-session-timeout-before` (34.4 s), `plan-pm-silent-dead-before` (30.1 s), `plan-pm-runtime-launch-fail-before` (31.1 s), `plan-private-browser-before` (99.9 s), `plan-private-browser-solo-test-before` (1.2 s), `plan-font-build-share-before2` (271 ms build), `plan-audit-satellite-network-solo-before` (5m31s), `plan-satellite-network-solo-before` (5m37s); seamed greens `plan-pm-session-timeout-seamed`, `plan-pm-silent-dead-seamed`, `plan-pm-runtime-launch-fail-seamed3`, `plan-dilutor-timeout-seamed`, `plan-pm-defaults-seamed`, `plan-private-browser-shared-seamed`; unseamed reds `plan-defaults-unseamed-red`, `plan-dilutor-default-unseamed-red2`, `plan-pm-session-timeout-unseamed-red`, `plan-pm-silent-unseamed-red`, `plan-pm-runtime-launch-fail-unseamed-red`, `plan-dilutor-timeout-unseamed-red`; fault reds `plan-pm-session-timeout-fault-red`, `plan-pm-silent-fault-red`, `plan-pm-runtime-launch-fail-fault-red`, `plan-dilutor-timeout-fault-red`; solo-after `plan-private-browser-solo-after`.

No model stage, no outside calls, no paid launches, no restart boundaries. The temporary seam edits in `page-measure.mjs` and `audit-core.ts` plus the four fault edits were discarded before the test commit; `git status` shows only the five test files modified.
