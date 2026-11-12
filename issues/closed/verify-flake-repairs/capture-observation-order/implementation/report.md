# Implementation report — capture-observation-order

## Base and head

- Base after refresh: `38e75f1c57` (prior `a791482f`; refresh pulled in the sibling settle-accounting fix that added renderer-side fetch/XHR counters).
- Head: `5ee1256adaf835a496b963aae2af5bae3f3cb85f`.
- Commits: `b038649539` criterion witnesses (tests, red-first); `5ee1256ad` product fix.

## Changed files and why

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — `captureRoute` settle now opens a quiet epoch only after the marker request it sends through `page.evaluate` has been observed on the same request path (`request` event through the route intercept), replacing the 100 ms wall-clock `settleQuietWindowMs`. Markers are fulfilled locally (204) before digest, `routeFetchCount` and `responses`, never enter `pending`, are counter-transparent (renderer-side decrement plus a Node-side `onScriptRequest` skip), and are keyed by a monotonic `inFlightMarker`/`quietEpoch` pair so stale markers and cross-width state cannot satisfy a later epoch. `cancelled()` wraps settle's page calls so the bound timer and per-width teardown cannot leave pending evaluates. `startedSeq` and `Date.now` removed; `settleTimeout` is the only clock.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — criterion witnesses: `/img` (a request class uncounted by the renderer-side script counters) stalled via SIGSTOP of the capture browser's network service announces during the next width's in-flight navigation, proving the old window's drop; and a bound-blocked order proof. The witness commit was amended to expect the exact route-fetch count (10): `captureSite`'s sitemap probes reach the server but are not route fetches.

## Proof results

- W1U1 (red-first): T1 red on base `38e75f1c57`, green on `5ee1256ad`. Logs: `check-t1-stalled-observation-witness-base2-1794416233763-3615070.log`, `check-t3-bound-blocks-order-proof-1794415194355-2000508.log`.
- Whole capture surface: `bun test ... -t "capture"` — 26 pass, 0 fail on `5ee1256ad`. Log: `check-capture-selector-implemented4-1794417129088-607407.log`.
- Configured `checks`: `akrogon verify` on committed head — `verify leaf 5ee1256adaf835a496b963aae2af5bae3f3cb85f: green`.

## Criteria

1. Requests announced during the next width's in-flight navigation (stalled observation) are recorded — T1 witnesses it at both widths; trace confirmed marker arrival before the dropped `/img` announce.
2. Width leaves only after an order proof — `seenMarkerSeq >= inFlightMarker` while quiet is the sole return path.
3. Every existing settle case keeps its expectation — full `-t "capture"` selector green.
4. Bound stays the only clock — `settleQuietWindowMs`, `quietSince`, `Date.now` deleted; bound error still names pending requests (T3 green).
5. Marker traffic never in results — `routeFetchCount === 10`, `responses` contains no `capture-order` URL, markers skipped by `pending`/`onScriptRequest`.
6. Red-first: T1 red on the refreshed base before the fix.

## Limitations

- Marker ordering rests on the P5 bounds (one Chromium, one frame, main-document requests). Service workers and style/layout-initiated requests are unmeasured; the script counters cover fetch/XHR, the marker covers the rest.
- Live bound cases can still go red on a starved host — the bound message names them, unchanged behavior.

## Commands

- `akrogon run-check --name t1-stalled-observation-witness-base2 -- bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "capture records requests whose observation stalls"` — exit 1 on base (expected red).
- `akrogon run-check --name capture-selector-implemented4 -- bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "capture"` — exit 0.
- `akrogon verify` — green on `5ee1256ad`.

## check.fix after red merge ending — 2026-11-11 (A)

- Rejected run: `akrogon verify --attempt a60d601a-eb34-47f2-a344-333963bb1b75`, runs `eaf2ada1` (M1 blepsis launch collision, M2 design-prep) and retry `1733afeb` (M3 font-gate `Target.getTargets` cdp_timeout). Base `c4c0a819c9`, rejected head `7a80ef44c5`.
- Reproducing command (B's recorded): `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts -t "a loaded fallback font with no visible text use refuses"`.
- Refresh: fetch showed `origin/main` unchanged at `c4c0a819c9`; branch already at the rebased top `7a80ef44c5` — no rebase needed.
- Red result on the rejected head, reproduced in this worktree: `check checkfix-m3-repro: 1` — `implementation/check-checkfix-m3-repro-1794420282490-1467590.log` (same `Timeout: Target.getTargets`).
- Retry on the unchanged head: `check checkfix-m3-retry: 0` — `implementation/check-checkfix-m3-retry-1794420347413-1665750.log`, pass in 1.4 s. Recorded `inconsistent`: the red has no cause in the leaf diff (host load average ~26 with a concurrent akrogon run holding a live browser; the same test passed in B's rejected-run retry for other units).
- No product or test repair was needed; no commits this pass.
