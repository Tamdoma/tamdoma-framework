# Plan: review-html-no-store

Date: 2026-11-28. Seat: A, plan.synthesis.

## Scope read

Brief done-criteria:

1. Through the kit wrapper booted in local workerd with real `ASSETS` and `run_worker_first: true`, a GET for an HTML page carrying `If-None-Match` equal to that page's asset etag answers 200 with both Lens scripts (`REVIEW_RUNTIME_URL` in head, `REVIEW_WIDGET_URL` in body). On the base commit the same case answers 304 (red first, observed at charting). Proof: own test in the existing workerd harness.
2. In the same harness, the review-mode HTML response to a GET and to a HEAD carries `cache-control: no-store` and no `etag` header. On the base commit both carry the asset etag (red first, both observed at charting). Proof: own test, same harness.
3. In the same harness, a GET for a non-HTML, non-media asset through the wrapper answers 200 with its body, its own `etag` and its own `cache-control` (no `no-store`), and no Lens scripts. Proof: own test, same harness.

Design bindings honored: decision 1a exactly (strip `if-none-match` and `if-modified-since` unconditionally for non-media paths through `new Request(request, { headers })`; rewritten HTML carries `cache-control: no-store` and no `etag`; no go-live step); proofs in the existing Miniflare harness of `test/media-range.test.ts` with assets staged by `stageAssets`, never the empty fixture `dist`; tests assert behavior, not header text copies; this leaf does not touch `integrations/lens/review-csp-contract.ts` or `deploy-log.schema.json` (leaf `review-image-kind`), does not edit `deploy-core.test.ts` (no case there asserts `etag` or `cache-control` on wrapper output, verified live 2026-11-28: the only `cache-control` mention is the upload probe's `private, no-store`, unrelated). All criteria are mechanical with one right answer; no model-choice reading applies anywhere in this leaf.

## Decisions

- D1: in `lens-review-worker.mjs` `fetch`, after the media branch, the request sent to `env.ASSETS` is built once as `new Request(request, { headers })` where `headers` is a `new Headers(request.headers)` copy with `if-none-match` and `if-modified-since` deleted. The strip is unconditional for every non-media path, every method; `new Request(request, ...)` keeps method and body by the Fetch standard. The `isMediaPath` branch is untouched and keeps `If-Range`/`Range` (the existing media range tests stand).
- D2: the rewritten HTML response is built as today (`new Response(html, response)` plus the existing CSP reconciliation) and additionally gets `headers.set('cache-control', 'no-store')` and `headers.delete('etag')` on `reviewResponse` before `HTMLRewriter.transform(reviewResponse)` — transform preserves headers, the same mechanism the existing CSP mutation already relies on. Applied to every HTML response regardless of method: GET and HEAD share the path (no method guard, per the withdrawn-guard line in the design). Non-HTML responses are returned as `env.ASSETS` answers them, unchanged.
- D3: the asset-etag oracle the conditional-GET test needs is a plain passthrough Miniflare boot (`return env.ASSETS.fetch(request)`) over `boots.review`'s own staged `dist` directory. Measured at planning (probes below): workerd asset etags are not per-content (same content, different file names or directories: different etags) but are stable across instances over the same directory and across same-content rewrites of one file. The cross-boot oracle used in the existing test file (`boots.media`) cannot work — the boots stage copies in different directories — so the oracle must share the review boot's directory exactly. The oracle is test-side only; no kit file is involved. Self-validation: on the base wrapper the red shows `Expected: 200, Received: 304`, which can only happen when the oracle's etag is the very etag the review boot's ASSETS computes for `/index.html`; a mismatched oracle would have produced a false-green 200. Recorded below.
- D4: criterion 3's non-HTML asset is `style.css` (`body { color: black; }`), staged inside `stageAssets` so every boot's copy is identical. Serving it through the wrapper exercises a non-media non-HTML path. The oracle boot answers its raw etag, cache-control and body; the test compares the wrapper response byte- and header-for-header against those values, which is the literal meaning of "its own etag, its own cache-control, its body" and needs no knowledge of workerd's etag derivation. Worker-side asset responses are immutable across the worker boundary (measured: mutating one throws and workerd answers 500), so "unchanged" is the natural shape of the passthrough; the deliberate break for this criterion uses the copied-response shape a real implementation must use, recorded below.
- D5: script-presence assertions use the full literal URLs `https://lens.tamdoma.ai/widget-runtime.js` (in head, before `</head>`) and `https://lens.tamdoma.ai/widget.js` (after `</head>`, before `</body>`) — the values `RUNTIME_URL`/`WIDGET_URL` resolve to in `integrations/lens/review-csp-contract.ts`, in the file's existing literal style. The exact `cache-control` equality assertion `toBe("no-store")` matches decision 1a's literal interface ("carries `cache-control: no-store`"); this is behavior, not a header text copy in the signpost's sense, since the header value is the mechanism.
- D6: `if-modified-since` stripping is unobservable in this harness and gets no case. Traced: workerd assets carry no `last-modified` (measured at planning and charting), so a conditional `If-Modified-Since` request never 304s whether the header is stripped or not (measured: 200 either way). There is no observable state a violating implementation (keeping the header) would produce differently. The strip still ships per decision 1a as part of the same one-time operation as the `if-none-match` strip; criterion 1's red proves the strip operation runs.
- D7: no criterion covers request bodies or the media branch; none is added (design exclusions, B,C leaf review). No criterion covers a conditional GET on non-HTML; the passthrough test proves the strip does not break the non-HTML path, and a browser-useful conditional answer there is the cost accepted in decision 1a.
- D8: proof command form: `akrogon run-check --name <label> -- bun test ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` at file level, the same shape the charting baseline used. No `merge_checks` or whole-suite requirement is added beyond what the brief names; the configured `checks` command `cheap` (`bun run framework:verify:cheap`) is the implement-end gate as usual, not a criterion proof.

## Interface needs

- `lens-review-worker.mjs` default export `fetch(request, env)` and named exports `RUNTIME_URL`, `WIDGET_URL`, `reconcilePolicy` stay exactly as designed; no new interface.
- No new package, no new env input, no new proof machinery: bun test and the fixture's pinned Miniflare exist at `AKROGON_BASE` (fixture `test/fixtures/upload-review-miniflare`, miniflare 5.20260926.1-alpha; the file's `createFixtureRoot` install path is unchanged).
- `akrogon status review-html-no-store` shows no `Missing:` lines. `env_names` lists `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`; the design names no credential use and every proof is local workerd — nothing needs them. Nothing paid, no operator blocker.

## Read-first list

- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` — the wrapper's `fetch`, the only product file.
- `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` — the harness: `bootWorker`, `stageAssets`, `boots`, the new oracle boot and criterion tests.
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/upload-review-miniflare/dist/index.html` — the staged HTML page.
- `integrations/lens/review-csp-contract.ts` lines 1-2 — the literal script URLs.
- `issues/chart/lens-review-wrapper/forks/review-fixes.md` `## Charting proofs` 1 — base observations this leaf's tests reproduce as red.
- `issues/config.yaml` — checks: `cheap` only; no merge_checks addition.
- `learnings/history/2026-11-25-miniflare-dispatchfetch-under-bun.md` — why tests fetch the server origin directly (this file already does).

## Waves and units

One implementation unit: U1 `wrapper-no-store` owns `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` and implements D1+D2. The test file is already committed at plan time; nothing else changes. Every wave holds exactly one unit, so the run is serial-solo: implement-issue's rule has A implement the plan itself with no workers.

U1 verification: the four criterion tests green in `bun test ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` (the whole file, so the pre-existing media and rewrite cases stay green beside them), then `akrogon verify` at implement end per the standard flow.

## Criterion proofs

### Criterion 1 — conditional HTML GET answers 200 with both Lens scripts

- Mechanical behavior proven by test `review wrapper answers a conditional HTML GET with 200 and both Lens scripts` in `media-range.test.ts` (committed at plan time, d325ca50d5). Boundary: real workerd through the real kit wrapper over real `ASSETS` serving the staged `dist`, `run_worker_first: true` — the exact harness the criterion names. State before: browser-equivalent conditional request carrying the page's real asset etag (learned from the oracle over the same directory). State after: 200 with the rewritten body, runtime script in head, widget script in body. Product failure it catches: the #935 forward case — a wrapper that forwards `If-None-Match` to ASSETS answers 304 and the toolbar never appears.
- Command: `akrogon run-check --name media-range-criteria -- bun test ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts`. Size: seconds (measured 1.2s at planning). Rerun trigger: any change to `lens-review-worker.mjs` or `media-range.test.ts`.
- Red at planning: natural red on the base wrapper, `Expected: 200, Received: 304` — the failing output also validates the oracle (D3), since a 304 requires the etag to match. Recorded below. No temporary edit needed: the base defect is the violation state.

### Criterion 2 — HTML GET and HEAD carry no-store and no etag

- Mechanical behavior proven by tests `review wrapper answers an HTML GET with cache-control no-store and no etag` and `review wrapper answers an HTML HEAD with cache-control no-store and no etag` (same file and command). State before: unconditional GET and HEAD through the wrapper. State after: both carry `cache-control: no-store` and no `etag`. Product failure it catches: the #935 reverse case — a stored review-mode copy keeping the asset's strong validator, reusable after review mode is off.
- Same command, size and rerun trigger as criterion 1.
- Red at planning: natural red on the base wrapper for both tests, `Expected: "no-store", Received: "public, max-age=0, must-revalidate"`. Recorded below. No temporary edit needed. The HEAD case is its own test so a GET-first failure cannot mask the HEAD evidence.

### Criterion 3 — non-HTML non-media passthrough unchanged

- Mechanical behavior proven by test `review wrapper passes non-HTML assets through unchanged` (same file and command): `/style.css` through the wrapper answers 200, body byte-equal to the oracle's body, etag equal to the oracle's etag, cache-control equal to the oracle's (`public, max-age=0, must-revalidate`, no `no-store` anywhere), no Lens script URLs. Boundary: same real harness. Product failure it catches: an implementation that applies `no-store`/etag-stripping or script injection beyond HTML responses, or strips more than the two conditional headers in a way that corrupts the passthrough.
- Same command, size and rerun trigger as criterion 1.
- This criterion is green on the base wrapper (the defect does not touch it — verified in the same planning run: `(pass) review wrapper passes non-HTML assets through unchanged`), so its red evidence comes from the deliberate break per the condition-trace rule, recorded below.

### Decision-condition check (per plan rule)

- D1/D2 against criterion 1's condition (conditional GET must not yield 304): violation state exists live on the base wrapper; the natural red `Expected: 200, Received: 304` is the case that fails on the violation. No temporary edit needed — the violation is the pre-fix state itself.
- D2 against criterion 2's condition (both GET and HEAD must carry no-store, no etag): same form — the violating state (asset cache headers copied through) is live on base and both tests are red at planning. The HEAD half additionally covers the method-guard violation shape (an implementation applying the header change to GET only): it fails on that violation by construction.
- D1/D2 against criterion 3's condition (non-HTML must keep its own validators, no `no-store`): the base is green, so the case was shown red at planning by a temporary edit making the realistic violation — `no-store` applied to the non-HTML passthrough through the copied-response shape — discarded before the test commit. Red output recorded below.
- D6 records the one traced condition that cannot break observably: `if-modified-since` stripping, no case possible in this harness, reason traced and recorded.
- No decision involves freshness windows, retries, cross-invocation state or loops; the strip and the response rewrite happen inside one `fetch` invocation, so no async traced condition applies. No count-over-passing-cases evidence is used anywhere.

## Test red recordings (planning)

### Run 1 — natural red on the base wrapper

`check media-range-plan-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-review-wrapper/review-html-no-store/implementation/check-media-range-plan-red-1795907816261-266888.log` — exit 1, 29 pass 3 fail, 1199ms. All pre-existing tests green; exactly the three new criterion-1/2 tests red, criterion-3 test green as predicted:

- `review wrapper answers a conditional HTML GET with 200 and both Lens scripts`: `Expected: 200, Received: 304` — the #935 defect reproduced at the real boundary, and the oracle validated by the match itself (D3).
- `review wrapper answers an HTML GET with cache-control no-store and no etag`: `Expected: "no-store", Received: "public, max-age=0, must-revalidate"`.
- `review wrapper answers an HTML HEAD with cache-control no-store and no etag`: `Expected: "no-store", Received: "public, max-age=0, must-revalidate"`.
- `(pass) review wrapper passes non-HTML assets through unchanged` — criterion 3 green on base as predicted.

### Run 2 — criterion 3 deliberate break, discarded before the test commit

Temporary edit on the uncommitted wrapper: the non-HTML branch copied the response (`new Response(response.body, response)`) and set `cache-control: no-store` on the copy — the over-application violation in the shape a real implementation must use. `check media-range-plan-red-c3-real: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-review-wrapper/review-html-no-store/implementation/check-media-range-plan-red-c3-real-1795908705572-800522.log` — exit 1, 1 fail:

- `review wrapper passes non-HTML assets through unchanged`: `Expected: "public, max-age=0, must-revalidate", Received: "no-store"` — the test fails exactly on the violated condition. Edit discarded (`git checkout`), never committed.

A first cruder break (mutating the immutable asset response headers in place) answered 500 instead and also turned the test red; recorded in `implementation/check-media-range-plan-red-c3-1795908267293-322672.log` and superseded by the realistic shape above. Side measurement from that attempt: workerd asset responses are immutable across the worker boundary.

### Oracle measurements at planning (door probes, not leaf tests)

- Two Miniflare instances over the same asset directory answer identical etags for `/index.html` and `/style.css`; same content in different directories or under different file names answers different etags; rewriting one file with identical content keeps its etag. Hence D3's shared-directory oracle and D4's per-boot identical staging.
- `if-modified-since` alone on an asset answers 200 with no `last-modified` present either way — the D6 unobservability trace.

## Docs checklist

- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — read; documents the wrapper's existence, byte-equal copying and phase flow, nothing about caching semantics or validators: no claim goes stale, no edit.
- `docs/reference-index.md` — no review-wrapper cache content: no edit.
- `.claude/guides/testing.md` — no wrapper or caching claims: no edit.
- `integrations/docs/` — no wrapper cache claims: no edit.
- No agent doc names the review wrapper's response headers: the leaf affects no doc.

## Notes for review

- Brief-vs-design conflict: none found.
- B's standing dissent (etag deletion redundant under no-store) is noted in the design; decision 1a is binding and this plan implements both.
- Browser storage behavior under `no-store` stays unproven by a browser run (RFC 9111 §5.2.2.5 standard property), as the design states; the report will restate this.
- `upload-review-rejection.test.ts` serving the empty fixture `dist` (chart finding) is recorded only, not repaired here, per design exclusion.
- Consumers with wrappers installed before this fix re-run prep; `runReviewDeploy`'s byte-match `assertReviewWrapperMatchesKit` halts on drift, so no migration is needed (signpost 4a).
