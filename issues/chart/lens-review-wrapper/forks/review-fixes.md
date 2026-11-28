# Review wrapper fixes: fresh HTML and the logo image

## Question

1. #935: how should the review wrapper stop a browser reusing a pre-review copy, and a review copy after go-live?
2. #939: how should the review CSP allow the partner logo?
3. One leaf or two?

### Carries

- Signposts `forks/signposts.md` `## Taken` (A's picks, full autopilot): 1a carried values (one home per fact; remove the cause; fix at the layer that owns the invariant; deterministic test at the real boundary over fixtures; new walks and builds only), 4a no live-state repair, 5a proofs over recorded responses or local wrangler/workerd, 6a check main first.
- Operator words for the handed list: "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance."
- No seed decision on #935 or #939.

## Findings

Blind maps `slots/map-a.md`, `slots/map-b.md`, `slots/map-c.md`; merged notes `slots/review-fixes-merged.md`; rebuttals `slots/review-fixes-rebuttal-b.md`, `slots/review-fixes-rebuttal-c.md`.

- Main check: `lens-review-worker.mjs`, `review-csp-contract.ts`, `deploy-core.ts` are unchanged on origin/main (2026-11-28); Lens repo at 8b8b402 equals origin/main.
- Cause #935 (A,B,C): `lens-review-worker.mjs` `fetch` forwards the browser request with `If-None-Match` to `env.ASSETS.fetch` and builds `new Response(html, response)`, keeping the asset `etag` and `cache-control: public, max-age=0, must-revalidate`. deploy-core reads no `etag` or `cache-control` on review HTML (`probeReviewWidget`, `verifyServedCsp`).
- Cause #939 (A,B,C): `REVIEW_REQUEST_KINDS` has no image kind; Lens widget logo is an `<img>` with `src` `<API origin>/public/partners/<id>/logo` (`workers/widget/src/widget-js.ts`, `workers/api/src/handlers/publicSessionExchange.ts`); Lens `docs/widget.md` already says `img-src` must allow the API origin (C).
- Kind list homes: `data/deploy-log.schema.json` closed `oneOf` per `request_kind` (B,C), `integrations/tests/lens.test.ts`, `test/review-csp-cases.ts` (cases using `img-src` as unrelated directive, C), `deploy-core.test.ts` (A,B,C).
- `createFixtureRoot` skips `dist`: `media-range.test.ts` `stageAssets` stages assets by hand; `upload-review-rejection.test.ts` serves the empty fixture `dist` (B rebuttal D3).
- `new Request(request, { headers })` keeps a POST body (B D1, C probe); C withdrew its GET/HEAD guard.
- Out of scope, recorded only: `inline-style` vs Lens `docs/widget.md` (C); `upload-review-rejection.test.ts` possibly passing on 404 (B).

## Charting proofs

1. Asset conditional behavior through the wrapper (free, local).
   - command: `bun etag-probe.ts` (door scratchpad; boots the kit `lens-review-worker.mjs` with `run_worker_first: true` and `media-worker.mjs` with `MEDIA_ROUTE_PATTERNS` in Miniflare over the fixture `index.html`, the same boot as `test/media-range.test.ts` `bootWorker`)
   - inputs: GET `/`; GET `/` with `If-None-Match` equal to the instance's asset etag
   - identity: local user, no credential
   - version: miniflare 5.20260926.1-alpha (fixture `test/fixtures/upload-review-miniflare`), compatibility date 2026-09-01, framework main a1eaa34974
   - date: 2026-11-28
   - result: review GET 200, Lens scripts present, `etag` equal to the asset etag, `cache-control: public, max-age=0, must-revalidate`; review GET with matching `If-None-Match` 304, `content-type: text/html; charset=utf-8`, no Lens body; review-off GET with matching `If-None-Match` 304. B and C reproduced independently; B and C saw `If-Modified-Since` alone give 200 and no `last-modified`.
   - cleanup: both Miniflare instances disposed, temp dirs and fixture root removed (printed by the probe)
   - rerun after leaf review, same command with HEAD added: review HEAD / 200 carrying the asset etag and `public, max-age=0, must-revalidate` (B leaf review L3).
   - limits: local workerd, not live Cloudflare; the live 304 is the reporter's observation (#935); browser storage behavior is from RFC 9111, not run in a browser.
2. Lens logo URL (free, read-only).
   - command: `curl -sS -o /dev/null -D - https://tamdoma-lens-api-production.withered-silence-050f.workers.dev/public/partners/tamdoma/logo`
   - identity: anonymous
   - version: production Lens API on 2026-11-28
   - date: 2026-11-28T18:58:28Z
   - result: HTTP 200, `content-type: image/svg+xml`
   - cleanup: none needed (read-only)
   - limits: does not prove the deployed widget build matches Lens 8b8b402; the `<img>` element is from source.

## Taken

A's pick under full autopilot (operator words 2026-11-28 "Full Autopilot Mode."), not operator words: 1a, 2a, 3a.

1a. The wrapper removes `if-none-match` and `if-modified-since` from the request it sends to `env.ASSETS` (unconditionally, non-media paths, `new Request(request, { headers })`), and the rewritten HTML response carries `cache-control: no-store` and no `etag`. Go-live gets no step of its own. Reason: the forward case is the conditional request reaching ASSETS, the reverse case is a stored review copy holding the asset's validator; stripping both conditional headers removes every conditional request to ASSETS (signpost 1a, remove the cause), `no-store` keeps any review copy from being stored, and deleting the copied strong `etag` removes a validator that claims the changed body equals the asset (RFC 9110 §8.8.3.2, C). Rejected: refetch on HTML 304 (relies on a 304 content type, optional per RFC 9110 §15.4.5); rewriting the etag and matching in the wrapper; purge or hash bump at go-live (does not reach browser caches); cache-header checks in `probeReviewWidget` (the kit byte-match `assertReviewWrapperMatchesKit` plus a workerd test already own it); a GET/HEAD guard (withdrawn by C). Standing dissent: B holds the `etag` deletion redundant under `no-store` (rebuttal D2). Cost accepted: during review mode unhashed non-HTML files lose 304s; browsers holding a review copy from the old wrapper keep it until that page changes (signpost 4a).

Binding avoidance mechanisms: the leaf's proof is a workerd test through the real wrapper and real ASSETS, staging assets the way `media-range.test.ts` `stageAssets` does, never the empty fixture `dist`; the test asserts behavior (conditional GET returns 200 with both Lens scripts; rewritten HTML is `no-store` with no `etag`), not header text copies.

2a. A fifth request kind `image-element` in `REVIEW_REQUEST_KINDS` and `REVIEW_CSP_REQUIREMENTS`: `requiredSource: REVIEW_API_ORIGIN`, `baseDirective: 'img-src'`, `directiveChains: [['img-src', 'default-src']]`, plus its branch in `data/deploy-log.schema.json` `reviewCspVerdict`. Reason: the contract is a table that reconcile and the deploy check already iterate, so one row reaches both with no new code path (one home per fact). Rejected: widget-side `data:`/`blob:` logo (still needs `img-src`, other repo); a second chain inside `api-connection` (different base directive, misnamed verdict); site adds the origin itself (refused by `reviewGrantFindings`, and #939 keeps production CSP Lens-free). Name `image-element` (A,C; B conceded).

Binding avoidance mechanisms: test cases that use `img-src` as an unrelated directive move to another directive and an explicit `img-src` case stays; a deploy-log schema validation over a five-verdict proof catches a missed schema branch.

3a. Two parallel leaves under one issue `lens-review-wrapper`: `review-html-no-store` (#935) and `review-image-kind` (#939); no `blocked-by` between them. Reason: different causes, disjoint production files, the cosmetic #939 test churn cannot hold back #935 (B,C). Rejected: one leaf (A's map; withdrawn after B and C). Both leaves carry both identities in `sources` (one completion owner).
