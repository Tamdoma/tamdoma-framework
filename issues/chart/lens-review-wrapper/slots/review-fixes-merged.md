# Merged notes: fork review-fixes (lens-review-wrapper)

Merged by A from the blind maps `map-a.md`, `map-b.md`, `map-c.md` (each written before reading the others). One fork, three questions shown together. Tags name the slots whose own map holds the line.

## Evidence (agreed)

- Wrapper `lens-review-worker.mjs` `fetch` forwards the browser request unchanged to `env.ASSETS.fetch` and copies all asset headers with `new Response(html, response)` (A,B,C).
- Local workerd (Miniflare 5.20260926.1-alpha, existing fixture), run independently by all three on 2026-11-28: review GET with `If-None-Match` equal to the asset etag returns 304 with `content-type: text/html` and no body; the review 200 keeps the asset `etag` and `cache-control: public, max-age=0, must-revalidate`; review-off answers 304 to the same etag (A,B,C). `If-Modified-Since` alone gives 200, no `last-modified` is sent (B,C).
- deploy-core reads no `etag` or `cache-control` on review HTML (`probeReviewWidget`, `verifyServedCsp`; only the upload probe checks `cache-control`) (A,B,C). Framework `_headers` never sets HTML `Cache-Control` (`write-policy.ts`) (C).
- Contract has four kinds, none for images; reconcile and the deploy check iterate the kinds (A,B,C). Lens widget logo is an `<img>` whose `src` is `<API origin>/public/partners/<id>/logo` (A,B,C); `docs/widget.md` already says `img-src` must allow the API origin (C). Read-only `curl` of that URL on 2026-11-28: 200 `image/svg+xml` (A).
- Kind list homes besides the contract: `data/deploy-log.schema.json` closed `oneOf` per `request_kind` (B,C); `integrations/tests/lens.test.ts` literal kind list and verdict count (A,B,C); `test/review-csp-cases.ts` cases that use `img-src` as an unrelated directive (B,C); `deploy-core.test.ts` failing-kinds string and verdict count (A,B,C).
- `reviewGrantFindings` already refuses any Lens origin in a production policy, `img-src` included (B,C).

## Q1 · #935: what does the wrapper change?

- Request side, strip the conditional header before `env.ASSETS.fetch` on non-media paths (A,B,C).
  - Strip `if-none-match` and `if-modified-since` (A,C). Reason: removes every conditional request to ASSETS, so a future `last-modified` cannot bring the bug back. Cost: none beyond one more header name.
  - Strip `if-none-match` only (B). Reason: ASSETS ignores `if-modified-since` today (B,C observed).
  - Strip only when GET/HEAD and a conditional header is present, as `fullAssetRequest` in `media-range.mjs` does (C). Reason: avoids rebuilding a request with a body.
- Response side:
  - `cache-control: no-store` on rewritten HTML (B,C). Reason: the browser never stores a review copy, so review-off has nothing to revalidate; states the rule directly (RFC 9111 §5.2.2.5). Cost: Chrome skips bfcache for review pages.
  - Also delete `etag` (A,C). C keeps both; A had `etag` deletion alone. B: with `no-store` the etag is moot.
- Rejected by all: refetch on HTML 304 (relies on a 304 carrying a content type, optional per RFC 9110 §15.4.5) (A,B,C); rewriting the etag and matching it in the wrapper (B,C); a purge or hash bump at go-live (A,B,C); adding cache-header checks to `probeReviewWidget` (C).
- Go-live needs no step of its own (A,B,C).
- Cost all accept: during review, unhashed non-HTML files lose 304s (`/_assets/*` is `immutable`, media has its own path) (C); browsers holding a review copy from the old wrapper keep it until that page changes, no live migration (B,C).

## Q2 · #939: shape of the CSP change

- A fifth row `requiredSource: REVIEW_API_ORIGIN`, `baseDirective: 'img-src'`, `directiveChains: [['img-src', 'default-src']]` in `REVIEW_REQUEST_KINDS` and `REVIEW_CSP_REQUIREMENTS`, plus its `deploy-log.schema.json` branch (A,B,C). Name: `image-element` (A,C) or `api-image` (B).
- Rejected by all: widget-side `data:`/`blob:` logo (still needs `img-src`, other repo) (A,B,C); a second chain inside `api-connection` (different base directive) (B,C); site adds the origin itself (blocked by `reviewGrantFindings`) (B).
- Risk noted: the image verdict joins `verifiedReviewProbeValid`, so it could halt a review deploy; reconcile widens first, so it fires only where other kinds would fail too (B).

## Q3 · one leaf or two

- Two leaves (B,C). Reason: different causes, disjoint production files, different urgency; the cosmetic #939 test churn cannot hold back #935.
- One leaf (A). Reason: half the lifecycle cost for a few lines each.

## Pitfalls and what removes each

- `createFixtureRoot` skips `dist`, so a test serving from the fixture copy gets 404s; the existing tests stage `dist` by hand (B; `media-range.test.ts` `stageAssets`) — removed by reusing that staging.
- A test that checks header text instead of behavior — removed by the workerd test asserting the conditional GET returns 200 with both Lens scripts (A,B,C).
- Schema branch forgotten — removed by a deploy-log validation over a five-verdict proof (B,C).
- `img-src` "unrelated directive" cases in `review-csp-cases.ts` change meaning — removed by moving them to another directive and keeping an explicit `img-src` case (C).

## Open questions

- Should `inline-style` (`'unsafe-inline'`) stay although Lens `docs/widget.md` says the widget no longer needs it? Out of scope (C).
- Do `upload-review-rejection.test.ts` cases pass for the wrong reason (404 from an empty `dist`)? Separate report (B).

## Where slots differ

1. Strip `if-modified-since` too (A,C) or not (B).
2. Strip unconditionally (A,B) or only for GET/HEAD with a conditional header (C).
3. `no-store` alone (B), `no-store` plus `etag` deletion (C), `etag` deletion alone (A, withdrawn by A after reading B and C: `no-store` states the rule).
4. Kind name `image-element` (A,C) or `api-image` (B).
5. One leaf (A) or two (B,C).
