# Map A: lens-review-wrapper

Written before reading B or C.

## Main check

The wrapper, the contract and deploy-core are unchanged between local main and origin/main (`git diff --stat HEAD origin/main` touches only access-gate files in dev-cf-workers-deploy). Lens repo at 8b8b402, equal to origin/main.

## #935 fresh HTML

Evidence:
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` `fetch`: forwards the browser request with its conditional headers to `env.ASSETS.fetch(request)` and builds `new Response(html, response)`, which keeps the asset `etag` and `cache-control`.
- Review config forces `assets.run_worker_first: true` (`deploy-core.ts`, review render and preflight halt "review Wrangler config assets.run_worker_first must be true"); review-off returns to asset-first with only `MEDIA_ROUTE_PATTERNS` worker-first.
- deploy-core has no check on `etag` or `cache-control` of review HTML (grep: only the upload probe checks `cache-control`).
- Free local probe, 2026-11-28, Miniflare 5.20260926.1-alpha from the existing fixture `test/fixtures/upload-review-miniflare`, script in the door's scratchpad (`etag-probe.ts`): review GET / gives 200, Lens scripts present, `etag` equal to the asset etag, `cache-control: public, max-age=0, must-revalidate`; review GET / with `If-None-Match` equal to that etag gives 304 with `content-type: text/html` and no Lens body; review-off GET / with its own etag gives 304. So the forward case (pre-review copy revalidated to 304 through the wrapper) and the reverse case (review copy carries the asset etag, so review-off answers 304 and the browser keeps the review copy) both follow from the wrapper keeping the asset validator and forwarding the conditional request.

Fork F1, request side (pre-review copy):
- O1 (A's pick): the wrapper drops `if-none-match` and `if-modified-since` from the request it sends to `env.ASSETS` for non-media paths. Two lines, no dependency on what a 304 carries. Cost: CSS/JS/image 304s are lost while review mode is on (staging only, a short window).
- O2: on an HTML 304 the wrapper refetches unconditionally. Keeps asset 304s but relies on the 304 carrying `content-type: text/html`, seen in Miniflare only, not on live Cloudflare (intake lists it as not inspected).
- Rejected: a purge or version bump at review deploy (fixes only browsers that have not cached yet at the next deploy, adds a deploy step).

Fork F2, response side (reverse case at go-live):
- O1 (A's pick): the rewritten HTML response drops `etag`. With `max-age=0, must-revalidate` and no validator the browser must fetch in full (RFC 9111 §4.3.1: conditional requests need a stored validator), so a review copy is never revalidated against the production asset after review-off. Go-live needs no step of its own.
- O2: `cache-control: no-store` on rewritten HTML. Also correct, changes one more header, and drops bfcache in some browsers.

Pitfalls: a test that compares header text instead of behavior (remove: test the conditional GET through the real wrapper in Miniflare and assert 200 with Lens scripts, and assert the review HTML has no `etag`); fixing only the forward case (the reverse case is the same validator).

## #939 partner logo

Evidence:
- `integrations/lens/review-csp-contract.ts`: `REVIEW_REQUEST_KINDS` has four kinds, none for images; `reconcilePolicy` and `evaluatePolicyOccurrences` iterate the kinds, so one more entry is both widened by the wrapper and checked by deploy.
- Lens `workers/widget/src/widget-js.ts`: logo is `document.createElement('img')` with `src = session.logoUrl`; `workers/api/src/handlers/publicSessionExchange.ts` builds `logoUrl` with `partnerLogoUrl(request, ...)` on the API origin; `handlers/publicPartnerLogo.ts` comment says sites already allow the API origin, which holds only for `connect-src`.
- Hand-copied kind lists in tests: `integrations/tests/lens.test.ts` (`expect(REVIEW_REQUEST_KINDS).toEqual([...])`, `REVIEW_CSP_REQUIREMENTS` toEqual) and `deploy-core.test.ts` (`failing_request_kinds` literal), plus `test/review-csp-cases.ts` per-kind expectations. Adding a kind touches them.

Fork F3: shape of the fix.
- O1 (A's pick): a fifth kind `image-element` (`requiredSource: REVIEW_API_ORIGIN`, `baseDirective: 'img-src'`, `directiveChains: [['img-src', 'default-src']]`). One entry, picked up by reconcile and the deploy check with no new code path.
- O2: change Lens to inline the logo as a data URI or fetch it over `connect-src` into a blob URL: both still need `img-src` to allow `data:` or `blob:`, and move work into another repo.

## Split

F4: one leaf closing #935 and #939, or two. A leans one leaf: both are a few lines in the review path, tested in the same Miniflare harness and contract tests, and one lifecycle run costs half of two. Two leaves would be the textbook split (different causes, independently checkable).

## Proofs needed before handoff

- `env.ASSETS.fetch` conditional behavior: observed locally (above). The live 304 is the reporter's observation; the fix relies on no property of live Cloudflare beyond "an unconditional ASSETS fetch returns 200 with the body".
- Lens logo request from the API origin: code read only; a read-only `curl -I <API origin>/public/partners/tamdoma/logo` would observe the 200 `image/svg+xml` the report states.
