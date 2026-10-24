# Implementation report: session-transport

All nine done-criteria pass. Base `c71f316ec937efa3739b8ac2e8ecf6f1863dc313` (= origin/main at refresh; fetch showed no movement, no rebase needed); committed head `d0f057a951665b53df7a55f7a6a4a2610f0899e5` on rebased base `5ee9b523642b53cd4bad131d8dbefcc6f8273522`. Review history: A `nits`, B `fix` (F6 repaired by B in `529bf3ff7`+`2324891cf`, F7 handed to A and repaired in `c9955e01b`); B re-check `ready`; merge attempt `7032b176-18ec-4979-bc74-8cc7203cc370` red on `test:audit-design-impeccable` variant-review-timeout-teardown — reproducing command `akrogon verify --attempt 7032b176-18ec-4979-bc74-8cc7203cc370` (configured: `run-check --name verify -- sh -c 'flock ... bun install --frozen-lockfile --backend=copyfile && akrogon guard own-modules && sh -c bun run framework:verify'`), rejected run base `5ee9b523` head `253d8fec` (`check-verify-1792447426516-1247125.log`); F8 repaired in `d0f057a95`, same command green at `st-f8-mergecheck: 0` (`check-st-f8-mergecheck-1792447985455-1586415.log`), `akrogon verify` green (`check-cheap-1792447654552-1539112.log`). B's `st-repair-*` logs under `implementation/` carry the refreshed criterion proofs on the repaired head.

## What changed

| Commit | Files | Change |
|--------|-------|--------|
| `0c6f0ebcc` | 5 test files | Criterion tests committed before product code (see plan.md table; reds recorded there). |
| `e1e17e625` | `page-measure.mjs`, `page-measure.test.ts` | Session transport: `bc()` routes accepted ops (+ single-target `stop`) to a lazy `blepsis serve` child per `realpathSync(runtimeDir)`; one-shot path preserved for pin/bare-stop/list_tabs; per-request 30 s deadline, silence watchdog sharing `sessionSilentFor`, `viaSession`-gated retry classification, old-blepsis `serve` detection with `BLEPSIS_INSTALL`, bounded `closeSession` wired into `closeBrowser` and the launch-failure catch; child carries `browserEnvTags` and every handle is unref'd; header comment updated. Helper fix inside: `withStubEnv` mkdirSync `recursive:true`. |
| `4307ce80d` | `page-measure.test.ts` | Test fixture correction: the returned-empty-failure case moved from `eval` to `navigate` (a retry-set op) so it discriminates the `viaSession` boundary; deliberate break showed 3 dispatches vs 1. `Test-Change:` trailer. |
| `529bf3ff7`, `2324891cf` | `page-measure-lifecycle.test.ts`, `page-measure.mjs` | check.repair B F6 (by slot B): reproduction test red (`CLOSED` printed, process still alive after 8 s), then `closeSession` clears its shutdown deadline in `finally` so a normally-closed session releases the event loop; the hang bound is retained. |
| `c9955e01b` | `page-measure.test.ts` | check.fix B F7 (this pass): `eval across` pending across the late reply's arrival observes the discard; deliberate break `st-break-latereply` red. `Test-Change:` trailer. |
| `d0f057a95` | `variant-review-timeout-teardown.test.ts` | Red-merge F8: the fixture's capture now beats its 1500 ms deadline (the leaf's intended speedup), so `runSelfTestCase` hit the missing `check` callback instead of timing out. The page now blocks its renderer (`while(true){}`) so the deadline exercises a pending capture at any transport speed. Red on rejected head `253d8fec8`: `st-f8-red: 1`; green after: `st-f8-green: 0`; reproducing merge_checks command rerun green: `st-f8-mergecheck: 0`. `Test-Change:` trailer. |

One mid-pass correction to product code before commit: `child.stdin.unref()` etc. are not functions under Bun's spawn streams; guarded by `typeof stream?.unref === 'function'` (Node sockets keep unref, Bun relies on `child.unref()`). Verified by `st-c4-concurrent-green`.

## Criterion results

### Criterion 1 — no per-op blepsis process; one serve per runtime: PASS

`check st-c1-storefront-green: 0` — real storefront capture through the dual-channel PATH shim: `procs.log` held exactly one `serve` spawn per runtime, every other spawn matching `--port <n> list_tabs` or `stop`; `ops.log` held 14 `open_tab` and 2 `navigate` per route from session requests. Red at base: Expected 1 `serve`, Received 0 (`check st-c1-storefront-red: 1`).

Deliberate break `st-break-oneshot: 1` — routing flipped to always-one-shot failed the process assertion while the capture still ran, proving the surface discriminates.

### Criterion 2 — fixture equality, both card modes: PASS

Detached worktree at `c71f316ec` (deps installed) vs head, `run-site-capture.ts` on the storefront fixture:

- `check st-c2-fixture-diff: 0` — `base-default` vs `head-default`: file inventory identical (29 files), all 14 PNGs byte-identical, all 15 JSONs field-equal after dropping `timings` and normalizing the loopback origin (both `http://127.0.0.1:<port>` and bare `127.0.0.1:<port>` forms in `request_hosts`).
- `check st-c2-nocard-diff: 0` — same for the `--no-card-measure` pair.

Artifacts: `/tmp/session-transport-vpebIt/{base,head}-{default,nocard}` plus `jsondiff.mjs`.

### Criterion 3 — Stopsol scratch copy: exit 0 both, identical inventory, head faster: PASS

Scratch copy of `Stopsol/website/dist` with `.build-origin.json` + `stopsol-project/.build-published.json` rewritten (`build_id session-transport-c3`, 34 HTML-derived routes), run back to back on this host:

- Base `c71f316ec`: exit 0, 34 routes, 68 captures, wall `3m36.359s` (`stopsol-base.time`).
- Head `4307ce80d`: exit 0, 34 routes, 68 captures, wall `1m39.965s` (`stopsol-head.time`) — 54% lower.
- `check st-c3-stopsol-inventory: 0` — `find` inventory identical (137 files); no value comparison per operator D1 O1.

Artifacts: `/tmp/session-transport-vpebIt/stopsol-{base,head}` outputs and `.time` files.

### Criterion 4 — concurrent dispatch, per-id replies: PASS

`check st-c4-concurrent-green: 0` — delayed `navigate` + quick `eval` on one session resolved in completion order (`eval` first), each caller receiving its own `stdout`/`stderr` (`blepsis eval failed: BROKEN-T3` for the failing request); the stub log shows one pid for all dispatches. Deliberate break `st-break-wrongid: 1` — replies echoing a wrong id produce no answer and the silence watchdog retires the session at the 30 s bound.

### Criterion 5 — bounds, no replay, retirement and restart: PASS

- `check st-c5-timeout-f7: 0` — a request unanswered past 30 s failed once as ambiguous (one dispatch logged) while concurrent pings kept the session alive; the 31 s late reply landed while `eval across` (dispatched ~30.3 s, delay 4 s) was pending and was discarded by its settled id — `across` still resolved ACROSS-OK and the session stayed productive. Deliberate break `st-break-latereply: 1` — misdelivering a settled-id reply to the first pending entry resolved `across` with LATE. (Repairs the earlier `st-c5-timeout-green` run, which ended at 30.035 s before the reply arrived and could not observe the discard — review B F7.)
- `check st-c5-dead-green2: 0` — silent session (`drop: *`) and dead session (`die` on receipt): `open_tab` rejected once at ~30 s with no replay; `eval` on a fresh pid succeeded; each path logged two serve pids.
- `check st-c5-retry-green2: 0` — returned empty failure on `navigate` dispatched once (no silent-engine retry over a session); returned `retryable:true` envelope on `open_tab` dispatched 3× over ≥3 s. Deliberate break `st-break-viasession: 1` — dropping `viaSession` replayed the empty failure 3×.

### Criterion 6 — captured stdout/stderr, same error shape: PASS

Covered inside `st-c4-concurrent-green` (distinct `stdout` per id, `stderr` surfaced through `bcOk`'s `blepsis <op> failed:` throw) and `st-c8-no-serve-green`.

### Criterion 7 — session lifecycle bound to runtime/owner, survives case close: PASS

- `check st-c7-closebrowser-green: 0` — real launch: ≥1 `blepsis serve` pid bound to the runtime after a page visit, zero after `closeBrowser`.
- `check st-c7-owner-exit-green: 0` — `bun -e` child opened a session and exited naturally within the bound (unref'd handles); the stub serve pid was gone after owner death (EOF drain).
- `check st-c7-case-green: 0` — after `closeCaseBrowser`, parent ops still succeeded on the same single serve pid.

### Criterion 8 — old blepsis, named failure, no fallback: PASS

`check st-c8-no-serve-green: 0` — shim answering `unknown command: serve` exit 2 → first op throws `blepsis open_tab failed: ... Install blepsis: ...`; spawn log contains exactly `serve` — zero accepted-op one-shots.

### Criterion 9 — every named scenario over the session: PASS

- `check st-page-measure-all: 0` — 16/16 in `page-measure.test.ts` (lost-reply mutating op dispatched once; dead-link non-zero naming the target; real-dir/link profile through `open_tab`+`stop`).
- `check st-fullid-head: 0` — full-id ops without pages.json; launch/close runtime logging; short-id refusal naming 8f3ec8e.
- `check st-runtime-head: 0` — mint/sweep/launch-failure suite unchanged green.
- `check st-lifecycle-head: 0` — cleanup cases plus the new serve test.
- `check st-storefront-all: 0` — 9/9 in `storefront-evidence.test.ts`.

## Verification

- `akrogon verify`: `verify leaf 4307ce80d: green` (`check-cheap` receipt `check-cheap-1792444950804-547102.log`).
- Deliberate breaks all reverted and re-proven green; break logs: `st-break-oneshot`, `st-break-wrongid`, `st-break-viasession`, plus `st-break-retry` (recorded as non-discriminating — the timeout path's stderr is non-empty so the one-shot heuristic cannot engage; the discriminating break is `st-break-viasession`).

## Known limitations

- An ambiguous (timed-out or dead-session) request may have applied its effect; the transport reports uncertainty without replay or rollback — recovery stays with the callers' measurement-boundary restarts (locked behavior).
- An open session is held alive only by pending requests' timers; a caller awaiting nothing lets the process exit with the session open (intended — EOF drains serve).
- Sessions persist until `closeBrowser` or owner death; a fabricated runtime deleted without `closeBrowser` leaves an orphan session until process exit (registry reaper tags bound to the owner's death cover the real-runtime path).

## Refresh record

One refresh check: fetch at implement start; `origin/main` was already `c71f316ec` — no rebase. Worktree `session-transport`, branch tip `4307ce80d`.

## 2026-10-19 B repair evidence

The initial results above describe `4307ce80d`. Current head is `2324891cf445c516cdc9becd7343957f23d7ac94`. Review F6 is fixed: `closeSession` now clears its shutdown deadline on completion instead of leaving the owner alive for 35 seconds. Regression commit `529bf3ff7` was red before product commit `2324891cf`. Review F7 remains open for A: the existing timeout test ends before its delayed reply arrives and does not yet prove late-reply discard.

`akrogon verify` is green on the repaired head (`check-cheap-1792445339522-582483.log`). Current planned combined scenario tests pass 20/20, lifecycle/runtime tests pass 9/9, and the process/op-count capture passes. Full repair check citations and the F7 handoff are in `review-B.md`.

Retained capture root: `/home/ivan/Work/infra/tamdoma/framework/issues/open/capture-transport/session-transport/implementation/repair-f6` (called `<E>` below). Base was `c71f316ec937efa3739b8ac2e8ecf6f1863dc313`; head was `2324891cf445c516cdc9becd7343957f23d7ac94`.

Criterion 2: both base and head ran the real capture CLI with `<E>/fixture.json`, so even manifest `dist_root` was identical. Each mode has 29 files, 14 byte-identical PNGs and field-equal JSON after only `timings` exclusion and loopback-origin normalization. `check st-repair-b-c2-current: 0` is kept at `implementation/check-st-repair-b-c2-current-1792445437741-617699.log`. Baseline fixture bytes are unchanged from base. The capture commands, run from each checkout, were:

```sh
bun .claude/skills/test-verify/scripts/run-site-capture.ts --handoff <E>/fixture.json --out <E>/<base-or-head>-default
bun .claude/skills/test-verify/scripts/run-site-capture.ts --handoff <E>/fixture.json --out <E>/<base-or-head>-nocard --no-card-measure
```

Criterion 3: reused the original scratch Stopsol dist and handoff `/tmp/session-transport-vpebIt/h/stopsol.json`, including its scratch-only build records. Ran base then repaired head immediately afterward on this host, with all other browser checks complete. Both exited 0 and produced 34 routes at widths 360/1440. Both inventories contain the same 137 filenames: 68 PNGs and 69 JSON files. Compared file/route/width inventories only, with no Stopsol value comparison.

| Revision | Wall time | Time record |
|---|---|---|
| Base `c71f316ec` | `3m47.592s` | `<E>/stopsol-base.time` |
| Head `2324891cf` | `1m08.035s` | `<E>/stopsol-head.time` |

Head wall time is 70.1% lower. Capture log: `implementation/check-st-repair-b-c3-captures-1792445740770-618090.log` (exit 0). Comparison log: `implementation/check-st-repair-b-c3-inventory-1792445749635-702414.log` (exit 0).

The paired command used Bash's `time` builtin, from the base checkout first and the head checkout second:

```sh
{ time bun .claude/skills/test-verify/scripts/run-site-capture.ts --handoff /tmp/session-transport-vpebIt/h/stopsol.json --out <E>/stopsol-base; } 2><E>/stopsol-base.time
{ time bun .claude/skills/test-verify/scripts/run-site-capture.ts --handoff /tmp/session-transport-vpebIt/h/stopsol.json --out <E>/stopsol-head; } 2><E>/stopsol-head.time
```

The temporary base checkout was removed after the captures and its absence checked. Retained outputs and handoffs are evidence, not cleanup leftovers. No new dependencies, proof machinery or live-action grants were needed.
