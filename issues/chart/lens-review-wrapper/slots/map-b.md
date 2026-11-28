# Map B: lens-review-wrapper

Slot B, 2026-11-28. Framework main at `a1eaa34974`, Lens repo at `8b8b402` (2026-11-21). Evidence tiers: T1 = observed by running, T2 = read in source, T3 = named outside source not run here.

## Summary

- F1 (#935): confirmed on main in local workerd, both directions. The wrapper forwards the browser's `If-None-Match` and passes the asset's `etag` through on a body it changed.
- F2 (#939): confirmed on main. The contract has no image kind, and the widget builds an `<img>` whose `src` is on the Lens API origin.
- Picks: M1 two edits in the wrapper `fetch` handler, M2 a fifth contract row, M3 no go-live step, M4 two leaves, M5 the #935 test in workerd.

## Evidence

- E1 (T1, local workerd, miniflare `5.20260926.1-alpha` from `test/fixtures/upload-review-miniflare/package.json`, 2026-11-28). Booted the kit wrapper the way `bootReviewWorker` in `test/upload-review-rejection.test.ts` does, with the assets directory pointed at the fixture's `dist/index.html`. Results:
  - Review `GET /`: 200, 196 bytes, widget present, `etag: "697bfd7a…"`, `cache-control: public, max-age=0, must-revalidate`, no `last-modified`.
  - Review `GET /` with `If-None-Match: <that etag>`: 304, empty body. This is the #935 forward case.
  - Review `GET /` with a future `If-Modified-Since`: 200. Static assets ignore that header.
  - Plain `env.ASSETS.fetch(request)` worker over the same file: 200, 74 bytes, no widget, the same etag as the review response.
  - Plain worker with `If-None-Match: <review etag>`: 304. This is the reverse case: a browser holding a review copy keeps it after review is off.
  - The 304 from `env.ASSETS` carries `content-type: text/html`, so it enters the rewrite branch at `lens-review-worker.mjs:36` and still leaves as a 304.
- E2 (T2). `lens-review-worker.mjs` `fetch`: line 34 forwards `request` unchanged, line 39 `new Response(html, response)` copies every asset header. E1 shows the copy keeps `etag` and `cache-control`.
- E3 (T2). `deploy-core.ts` `probeReviewWidget` (around 2645-2685) sends a plain `fetch(url)` and checks only status 200, `text/html`, script counts and placement, and CSP verdicts (`reviewResponseEligible`, `reviewPlacementValid`, `verifiedReviewProbeValid`, `absentReviewProbeValid`). No check reads `cache-control` or `etag` on HTML. The only `cache-control` assertion in the file is `UPLOAD_PROBE_HEADERS` for upload downloads. `contracts.ts` has no cache or etag field.
- E4 (T2). `review-csp-contract.ts`: `REVIEW_REQUEST_KINDS` is `script-element`, `stylesheet-element`, `api-connection`, `inline-style`. `api-connection` governs `connect-src` only. No row names `img-src`.
- E5 (T2, Lens repo). `workers/widget/src/widget-js.ts:205-211` creates `img.banner-logo` with `src = session.logoUrl` and `alt = 'Logo'`. `workers/api/src/handlers/publicSessionExchange.ts:14-16` builds `logoUrl` as `<API request origin>/public/partners/<id>/logo`. `publicPartnerLogo.ts:9-11` says the proxy exists so the site only has to allow the API host. The intake's alt text and URL match this source.
- E6 (T2). `reconcilePolicy` and `evaluatePolicyOccurrences` iterate `REVIEW_REQUEST_KINDS` over `REVIEW_CSP_REQUIREMENTS`. A new row needs no logic change.
- E7 (T2). The kind list has three more homes besides the contract: `data/deploy-log.schema.json` (one `oneOf` branch per `request_kind`, around line 451), `integrations/tests/lens.test.ts:66-130`, and `test/review-csp-cases.ts` (`EffectiveDirectives = Record<ReviewRequestKind, …>`, five directive records, nine `default-src` cases, one `img-src 'none'` case at line 128). `deploy-core.test.ts:1976` pins the failing-kinds string.
- E8 (T2). `effective-policy.ts` `reviewGrantFindings` flags any site policy that lists a Lens origin, with `REVIEW_ORIGINS` including `REVIEW_API_ORIGIN`. A site cannot fix #939 by adding the origin to its own `img-src`.
- E9 (T3). RFC 9111 section 5.2.2.5: a cache must not store a response with `no-store`. RFC 9110 section 13.1.2: `If-None-Match` with a matching validator yields 304. Cloudflare Workers static assets docs: default `Cache-Control: public, max-age=0, must-revalidate` with ETag revalidation, which E1 matches.

## Forks

### M1. #935: the smallest correct wrapper change

Pick: two edits in `lens-review-worker.mjs` `fetch`.

1. Forward the request without `if-none-match`.
2. Set `cache-control: no-store` on the rewritten HTML response.

Reason: edit 1 removes the forward case, because `env.ASSETS` can no longer answer 304 for a body the wrapper will not serve. Edit 2 removes the reverse case, because a browser that never stores review HTML has nothing to reuse after review is off. Each edit covers one direction and neither covers both alone (E1). Cost: about four lines, plus review-mode images and CSS with `max-age=0` lose their 304s and download in full. That only affects review hosts.

Rejected:

- O1 `no-store` only. The pre-review copy still revalidates to 304 (E1).
- O2 strip only. The stored review copy keeps the asset etag and revalidates to 304 after go-live (E1).
- O3 strip plus delete `etag`. It works, but it depends on a browser sending an unconditional request when no validator exists. `no-store` states the rule directly.
- O4 rewrite the etag and answer 304 in the wrapper. This adds validator logic for no reviewer benefit.
- O5 strip only for HTML requests, by `Accept` or `Sec-Fetch-Dest`, or refetch when the answer is 304. Both add a branch. E1 shows the 304 already looks like HTML, so content type cannot select it.
- O6 strip `if-modified-since` too. Static assets ignore it and send no `last-modified` (E1).
- O7 `env.ASSETS.fetch(request.url)`. It drops the method, so HEAD and POST turn into GET.

### M2. #939: shape of the CSP change

Pick: a fifth row in `REVIEW_CSP_REQUIREMENTS` and `REVIEW_REQUEST_KINDS`, with `requiredSource: REVIEW_API_ORIGIN`, `baseDirective: 'img-src'`, `directiveChains: [['img-src', 'default-src']]`. Name it for what it is, for example `api-image`.

Reason: the logo is an `<img>` from the API origin (E5), so any site with `img-src` or a bare `default-src` blocks it. The contract is a table and the row is data (E6). Cost: five contract lines, one schema branch, and expected-string updates in the tests listed in E7.

Rejected:

- O1 fix it in the widget (inline SVG, `data:` or `blob:` URL). Each still needs an `img-src` grant or injects partner-supplied markup.
- O2 widen `api-connection` to cover two base directives. That changes the row shape and the verdict type for one extra directive.
- O3 site adds the origin to its own `img-src`. `reviewGrantFindings` blocks it (E8), and #939 requires production CSP to stay Lens-free.
- O4 derive `REVIEW_REQUEST_KINDS` from the requirement keys in the same change. It is a refactor outside the report, and `satisfies Record<ReviewRequestKind, …>` already fails typecheck when a row is missing.

### M3. Does go-live need its own step?

Pick: no step. Reason: go-live cannot reach a browser cache, and after M1 no review copy is stored. `turnReviewModeOff` already proves the server side with `probeReviewWidget(…, "absent")`. Cost: none.

Rejected: a `Clear-Site-Data` header or an asset hash bump at go-live. Both add production behavior to clean up state M1 stops creating.

### M4. One leaf or two

Pick: two leaves. Reason: the outcomes are independent. #935 is a caching defect in the wrapper file, #939 is a missing row in the contract file. Neither fix changes the other's proof, and they touch different tests apart from `deploy-core.test.ts`. Cost: two small plans, with one shared test file to merge in order.

Rejected: one leaf. A failure in the CSP test churn (E7) would hold back the cache fix, which is the more urgent report.

### M5. Where the #935 proof lives

Pick: a workerd test beside `upload-review-rejection.test.ts`, asserting that a conditional GET returns 200 with the widget and `cache-control: no-store`. Reason: the defect is in how real `env.ASSETS` answers a conditional request. The fake `ASSETS` in `deploy-core.test.ts` returns whatever the test hands it and cannot hold the defect. E1 is the red result on main. Cost: one test, reusing the existing boot.

Rejected: a live Cloudflare run. Local workerd reproduces it, so the signposts rule it out.

## Pitfalls

- R1. `createFixtureRoot` skips any directory named `dist` (`fixture-install/index.mjs` `SKIP_DIRS`). A test that serves assets from `FIXTURE/dist` gets an empty site and every path returns 404. My first run hit this. The existing upload tests pass on that 404 because they only assert a status of 400 or more. Removed by pointing the assets directory at the repo fixture path, as E1 did.
- R2. Browsers that already hold a review copy stored before the fix keep it until that page's HTML changes. Nothing server-side removes it. The signposts rule out migrating live state, so the leaf should say so in its brief.
- R3. A site whose `_headers` gives HTML a `max-age` above zero is not fixed by edit 1, because the browser does not ask. Default static assets use `max-age=0` (E1). Out of scope unless a site does this.
- R4. `no-store` makes Chrome skip the back/forward cache for review pages. Accepted for review hosts.
- R5. Consumers get both fixes only on the next `prep` or review deploy, when `installReviewWrapper` recopies the kit. `assertReviewWrapperMatchesKit` halts on drift, so no extra step is needed.
- R6. With the fifth kind, `verifiedReviewProbeValid` requires the image verdict too, so a cosmetic logo problem could halt a review deploy with `REVIEW_CSP_REFUSED`. `reconcilePolicy` widens every header and meta policy first, so this only fires where the other four kinds would already fail.
- R7. The #939 schema branch in `deploy-log.schema.json` is easy to miss, since typecheck does not cover JSON. A deploy-log validation test over a five-verdict proof catches it.

## Questions the chart does not ask

- Q1. Does the deployed widget match Lens repo `8b8b402`? The intake symptoms match the source (E5), but I did not fetch the live `widget.js`.
- Q2. Should the upload tests in `upload-review-rejection.test.ts` be checked for R1? They may pass for the wrong reason. This is a separate report, not part of this chart.
- Q3. Does the widget make any other request kind the contract lacks (fonts, frames)? A grep of `workers/widget/src` for `url(`, `@font-face`, `iframe` and `new Image` found only the logo `<img>`.
