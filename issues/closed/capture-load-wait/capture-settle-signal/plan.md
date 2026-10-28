# Plan: capture-settle-signal

Replace the `networkidle` wait in `captureRoute` with request-lifecycle settlement, per the locked design and correction notes.

## Decisions

- **D1 — Bound option.** `CaptureSource` gains `settleTimeout?: number` (ms, default `30_000`), passed by `captureSite` into `captureRoute` as a new parameter. One bound per `captureRoute` call; it covers the `load` wait plus settlement after `goto` commits (correction F3). `page.goto`'s commit timeout stays `30_000` (out of bound scope; unchanged).
- **D2 — Pending accounting.** In `captureRoute`: `pending: Map<Request, { url: string; seq: number }>` and a `startedSeq` counter; `page.on("request")` inserts `seq: startedSeq++`; `requestfinished` and `requestfailed` delete. `loaded` is a boolean set by `page.on("load")`, attached before `goto`. Verified live: all three events fire through `context.route` interception (route-fulfilled requests included); `requestfailed` fires for `AbortController` aborts (`net::ERR_ABORTED`).
- **D3 — Nav-away cutoff.** At the new main-frame document's commit (`framenavigated`, gated on a main-frame document nav request seen since the previous commit), drop every pending entry except that nav request. Verified live: a request abandoned by navigation away emits **no** terminal event under interception (its route.fetch dies only at `context.close()`); `pushState` fires `framenavigated` with no document request, so the gate cannot drop live pending entries. Mechanism corrected at implementation — see Implementation notes (seq cutoff missed the resize-srcset race).
- **D4 — Settle loop.** After each width's `goto` commit: `deadline = now + settleTimeout`; wait until `loaded || pending.size === 0` (a request still pending means `load` cannot fire); then repeat — when `pending` is empty, snapshot `s = startedSeq`, run one page task (D5), and settle iff `pending` is still empty and `startedSeq === s`; when `pending` is non-empty, run one page task and re-check. Any check past `deadline` throws the D6 error. First check after the `load` wait runs no task (design: run one more task "and check again").
- **D5 — Page task.** `page.evaluate(() => new Promise(r => setTimeout(r, 0)))` — one real macrotask, lets response-driven microtasks and chains run. Verified: resolves on a navigated-away page; throws "Execution context was destroyed" mid-navigation, so that message joins "interrupted by another navigation" as a width skip.
- **D6 — Timeout error.** `Error(\`capture did not settle for route "${route}" at ${width}px within ${settleTimeout}ms; unfinished requests: ${[...pending].map(e => e.url).join(", ")}\`)`. Same error from the `load`-wait stage and the settle stage (a hung request blocking `load` still sits in `pending`, so its URL is named).
- **D7 — Doc comment.** The header comment of unchanged-output.ts describes `networkidle`; update that sentence to the settle semantics. No standalone doc names the mechanism (checked SKILL.md and docs/).

## Read-first

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — `captureRoute` navigate loop (~lines 560-640), `CaptureSource` (~line 73), `captureSite` context/drain (~lines 660-730).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — capture tests ~9600-10310 (`serveHttp`, `sharedCaptureBrowser`, `expectNoUnhandledRejection`); import list line 30.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` lines 2106-2107 — production caller, unchanged (no `settleTimeout` passed → default 30s).
- `issues/chart/capture-load-wait/forks/settle-signal.md` — taken decisions + corrections (F1-F3).

## Interfaces

- `CaptureSource` (type, +1 optional field), `captureSite` signature unchanged (field flows via `source`), `captureRoute` gains a `settleTimeout: number` parameter.
- Consumers: join prep in deploy-core.ts (default bound, no change); all test callers (unchanged).

## New tests (written and committed this pass, in deploy-core.test.ts beside the capture tests)

| Test | Criteria | Fixture | Cost |
|---|---|---|---|
| T1 `capture records and finishes a page that pings past load without a quiet window` | C1, C4 | `distDir` capture: `index.html`, `app.js`, `p.txt`; inline script fetches `/p.txt?w=${innerWidth}&i=${n}` every 400ms (starts >500ms-spaced never true → `networkidle` never quiet); 80 ticks at width 390 (~32s, outlives base's 30s bound), 2 ticks at width 1440. `settleTimeout: 45_000`. Asserts `documentStatus` 200, `app.js` digest, ≥1 ping per width marker, htmlNormalized marker. | ~34s |
| T2 `capture waits for a fetch chained off a delayed response at both widths` | C2 | `serveHttp`: `/a?w=` answered after 250ms, `/b?w=` instant; page `fetch("/a?w="+innerWidth).then(() => fetch("/b?w="+innerWidth))`. Asserts `/a` and `/b` responses for w=390 and w=1440 with digests computed from served bytes. | ~2s |
| T3a `capture fails its settle bound naming route, width and a load-blocking request` | C3 | `serveHttp`: `<img src="/hang.img">` never answered (blocks `load`). `settleTimeout: 1_000`. Asserts rejection message contains route `"/"`, `390`, `hang.img` URL. | ~1s |
| T3b `capture fails its settle bound naming route, width and a request hung after load` | C3 | `serveHttp`: `addEventListener("load", () => fetch("/hang.txt"))` (does not block `load`). `settleTimeout: 1_000`. Same assertions for `hang.txt`. | ~1s |
| T3c `capture defaults its settle bound to the current 30 s` | C3 | T3a's fixture, no `settleTimeout` passed. Asserts rejection message contains `30000`, `hang.img`, and elapsed ≥ 29_000ms. | ~30s |

### Red evidence (this pass, before the test commit)

- T1 on base: `networkidle` `TimeoutError` at ~30s — the missing behavior. (deterministic: pinger outlives 30s)
- T2 on base: green (base `networkidle` still waits for the chain, as the criterion states); shown red under a temporary edit replacing `waitForLoadState("networkidle")` with `waitForLoadState("load")` — reverted before commit. Recorded below after runs.
- T3a/T3b/T3c on base: `TimeoutError` naming no route, width or request URL → assertion failure (red).

Recorded run output is appended under "Red run log" below as runs complete.

## Condition checks (decisions vs criterion conditions)

| Condition | Decision that could break it | Case / traced reason |
|---|---|---|
| C1/C5: settle only when nothing pending **and** nothing started since previous check | D4 could settle on pending==0 alone | T1 red on base is that violation's shape (early/quiet settle would fail T1's ping assertions); the `startedSeq === s` re-check guards the between-check start |
| C2: a chained fetch started before the next check is waited for | D4's task could miss the `.then` chain | T2 fails when the post-check re-read is skipped (load-alone temp edit shown red) |
| C3: bound covers `load` wait and settle together | D4 could scope the bound to settle only | T3a fails if the `load` wait has its own 30s clock (asserts ~1s via message/elapsed shape); traced: single `deadline` set before the `load` wait |
| C3: default is 30s | D1 default could differ | T3c committed test (30s, deterministic) |
| C5: requests abandoned by navigation are excluded as today | D2/D3 could leave ghosts pending | D3 cutoff verified against live Chromium events (no `requestfailed` for nav-abandoned requests); existing test "capture resolves past a request the server never answers" exercises it |
| C5: an aborted in-flight request must not ghost | D2 delete only on `requestfailed` | Verified live: `requestfailed` fires (`net::ERR_ABORTED`) for route-held aborts; existing "/late" dispose test exercises it |
| D4 task on navigated-away page | D5 could throw uncatchable | Verified: mid-nav throws "Execution context was destroyed" → folded into the width-skip catch |

## Implementation notes

2026-10-28 — check.repair: reset the load state at each main-frame document commit, as design Q1 requires settlement after the current document loads; review-A F1 showed that the pre-goto reset can admit a previous document’s load.

2026-10-28 — D3 cutoff refined at implementation: seq-order pruning missed an abandoned request that starts *after* the nav request. Live repro (the join fixture's srcset `hero-1400.png`): the old document's viewport-resize srcset re-pick emits `request` between the width-1440 document request and its `framenavigated` commit, then emits no terminal event; ~1/50 capture hangs. Replaced with commit-boundary pruning: on `framenavigated` of the main frame gated on a main-frame document nav request seen since the previous commit, every pending entry except the nav request is dropped. `pushState` emits `framenavigated` with no document request, so the gate cannot drop in-flight requests. 200 consecutive fixture captures passed with the commit rule; the seq variant failed ~1/50. D3's contract (nav-abandoned requests excluded as today) is unchanged; only its mechanism moved from finished-nav-request to commit.

## Checklist (waves)

Serial-solo: every wave holds one unit (all units share `deploy-core.test.ts` / `unchanged-output.ts`), so implement-issue's rule has A implement the plan itself with no workers.

- **Wave 1 — U1 (product):** `unchanged-output.ts` — D1-D6 edits + header comment. Depends on: this pass's test commit. Owned paths: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`.
- **Wave 2 — U2 (verification):** run the per-criterion proofs below + `bun run test:cf-workers-deploy`; write `implementation/report.md` including the C6 line. Owned paths: leaf artifacts only.

## Done-criteria → proof

| Criterion | Proof command | Observation | Size | Rerun trigger |
|---|---|---|---|---|
| C1 | `bun test --isolate --timeout=120000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'pings past load'` | capture resolves; `responses` carries `app.js` + per-width `p.txt` digests — the recorded asset list the gate diffs | ~34s | settle loop or accounting changes |
| C2 | `./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'chained off a delayed response'` | `responses` contains `/a` and `/b` for both widths with expected digests | ~2s | settle condition changes |
| C3 | `./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'settle bound'` | rejection message names route, width 390, hung URL; bound honored at 1s and defaulted at 30s | ~32s | bound scoping or error text changes |
| C4 | `! grep -n "networkidle" .claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` + T1 green | no quiet-window wait remains in the capture path | seconds | any unchanged-output.ts edit |
| C5 | `bun run test:cf-workers-deploy` | every existing fixture case, nav-away, redirect, service-worker, decoded-body and disk-parity test passes unmodified | minutes | merge-boundary proof; model-facing inputs none |
| C6 | report.md contains the unproven-cause statement | one line in implementation/report.md | seconds | always |

A correction note for review: none. The brief and design agree; criterion 1's "records that page's assets" is read as the document plus `app.js` plus observed pings at both widths, which is what T1 asserts.

## Docs affected

No agent or human doc is affected. `unchanged-output.ts`'s own header comment is updated to describe settlement (it is code, inside the owned file).

## Red run log

All runs on the pre-change head (unchanged-output.ts unmodified except the T2 temporary edit, reverted before this commit).

- T1 `pings past load`, `check c1-ping-base: 1` — `(fail)` at 30,031 ms: `TimeoutError: waitForLoadState: Timeout 30000ms exceeded` at `unchanged-output.ts:677` (logs show "load event fired"). Deterministic red; the production failure shape.
- T2 `chained off a delayed`, base `check c2-chained-base: 0` — pass (base `networkidle` still waits for the chain, as the criterion states).
- T2 deliberate break `networkidle`→`load`, `check c2-chained-loadonly: 1` — `(fail)` at 59 ms: `/b` record `undefined`; expected digest `9983b8c1...` — the chained fetch is missed under `load` alone. Temporary edit reverted after the run.
- T3a `load-blocking request`, `check c3-bound-base: 1` — `(fail)` at 30,048 ms: message `waitForLoadState: Timeout 30000ms exceeded.` names no route, width or URL.
- T3b `request hung after load`, same run — `(fail)` at 30,039 ms, same TimeoutError.
- T3c `defaults its settle bound`, same run — `(fail)` at 30,028 ms: elapsed assertion passed shape but `hang.img` URL absent from the TimeoutError.
- Live-event verification (throwaway scripts, deleted): `request`/`requestfinished`/`requestfailed` all fire through `context.route`; `requestfailed` fires for AbortController aborts; nav-away-abandoned requests emit no terminal event (die at context close); `pushState` emits `framenavigated` with no document request; mid-navigation `page.evaluate` throws "Execution context was destroyed".

Check logs: `implementation/check-c1-ping-base-*.log`, `check-c2-chained-base-*.log`, `check-c2-chained-loadonly-*.log`, `check-c3-bound-base-*.log` under the leaf folder.
