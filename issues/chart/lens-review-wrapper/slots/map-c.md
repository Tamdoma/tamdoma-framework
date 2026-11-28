# Map C: lens-review-wrapper

Blind independent map by slot C (2026-11-28) for `Tamdoma/tamdoma-framework#935` and `Tamdoma/tamdoma-framework#939`.

## 1. Verified facts on `main` and `tamdoma/lens`

- **#935 confirmed on `main` and reproduced in local `workerd` (2026-11-28):**
  - `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` (`default.fetch`, lines 30–59) forwards `request` verbatim to `env.ASSETS.fetch(request)`, checks `content-type` for `text/html`, reads `await response.text()`, constructs `new Response(html, response)`, rewrites `content-security-policy`, and returns `new HTMLRewriter()...transform(reviewResponse)`.
  - Local Miniflare/`workerd` observation against the repo's installed fixture (`compatibilityDate: "2026-09-01"`, real `ASSETS` binding + `_headers`):
    - Raw `env.ASSETS.fetch` (`200`) emits `cache-control: public, max-age=0, must-revalidate`, `etag: "<32-hex-hash>"`, `content-type: text/html; charset=utf-8`, `cf-cache-status: HIT` (no `last-modified`).
    - Raw `env.ASSETS.fetch` with `If-None-Match: "<raw-etag>"` returns **`304`** **still carrying `content-type: text/html; charset=utf-8`**, `etag`, `cache-control`, and `bodyLen: 0`. (`If-Modified-Since` alone returns `200`.)
    - Current `lens-review-worker.mjs` on unconditional `GET` returns `200` with injected scripts and reconciled CSP, **but preserves the exact static `etag` (`sameEtagAsRaw: true`) and `cache-control: public, max-age=0, must-revalidate`**.
    - Current `lens-review-worker.mjs` on `GET` with `If-None-Match: "<raw-etag>"` enters the HTML branch (because the `304` carries `content-type: text/html`), runs `new Response("", response)` which keeps `status: 304`, and returns **`304` (`bodyLen: 0`)** — telling the browser to reuse its pre-review body without Lens scripts.
    - Current `lens-review-worker.mjs` on `HEAD` enters the HTML branch and returns `200` with the same static `etag` and `cache-control`.
- **What `deploy-core.ts` header checks accept today:**
  - Inspected every `.headers.get(` call in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (lines 1163, 1238, 1471, 2660, 2667, 3831, 3892).
  - `probeReviewWidget` (`deploy-core.ts:2646–2687`) checks only `response.status === 200`, `content-type` containing `text/html`, exact script counts/placement (`inspectReviewDocument`), and `content-security-policy` (header + `<meta>`). It never inspects `etag` or `cache-control`.
  - `verifyServedCsp` (`deploy-core.ts:3809–3846`, called during `runGoLive` on `canonical_host` after `turnReviewModeOff`) checks only `content-security-policy` against `.build-published.json`.
  - `probeUpload` (`deploy-core.ts:3849–3898`) checks `cache-control: private, no-store` only on upload download routes (`/_upload/...`), not HTML.
  - Framework `_headers` authoring (`.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:74–83, 449–473, 596–621`) reserves `cache-control` out of `security.headers`, sets `Cache-Control: public, max-age=31536000, immutable` only on `/_assets/*`, and refuses foreign `Cache-Control` rules on any path not provably disjoint from `/_assets/*` (which excludes `/*`). Thus framework HTML always inherits Cloudflare Static Assets' default `public, max-age=0, must-revalidate`.
  - Conclusion: dropping `etag`/`last-modified` and setting `cache-control: no-store` on rewritten review HTML breaks zero existing `deploy-core.ts` checks.
- **#939 confirmed on `main` and in `/home/ivan/Work/infra/tamdoma/lens`:**
  - `integrations/lens/review-csp-contract.ts:8–40` defines `REVIEW_REQUEST_KINDS = ['script-element', 'stylesheet-element', 'api-connection', 'inline-style'] as const`. There is no image kind and no `img-src` directive chain.
  - In `tamdoma/lens`:
    - `workers/widget/src/widget-js.ts:205–211` creates `document.createElement('img')` with `bannerLogo.src = session.logoUrl` and `alt = 'Logo'`. No other `<img>`, `blob:`, `data:image`, CSS `url()`, or `@font-face` exists in `workers/widget/src/widget-js.ts` or `workers/widget/src/widget-css.ts`.
    - `workers/api/src/handlers/publicSessionExchange.ts:14–17, 76` builds `logoUrl` as `${new URL(request.url).origin}/public/partners/${encodeURIComponent(partnerId)}/logo` (always on `REVIEW_API_ORIGIN`).
    - `workers/api/src/handlers/publicPartnerLogo.ts:9–35` proxies the partner logo from the API origin specifically so reviewed sites only need `REVIEW_API_ORIGIN` in `img-src`. `docs/widget.md:62–65, 127–130` explicitly specifies `img-src` must allow the Lens API origin.
  - Production leak protection already works: `.claude/skills/_shared/libraries/csp/effective-policy.ts:177–209` (`reviewGrantFindings`) scans every directive (including `img-src`) for `REVIEW_ORIGINS`, which already contains `REVIEW_API_ORIGIN`.
  - Schema coupling on `main`: `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json:417–480` (`$defs.reviewCspVerdict`) is a closed `oneOf` enumerating each `request_kind` and its exact `governing_directives` tuple. Any new kind must be added there too.
  - Note on consumer kit sync: `deploy-core.ts:2491` (`runPrep` -> `installReviewWrapper`) copies `REVIEW_WRAPPER_FILES` into the project, and `deploy-core.ts:2758` (`runReviewDeploy` -> `assertReviewWrapperMatchesKit`) enforces byte-equality (it does not re-copy on `review_deploy`; the #939 intake text slightly misstates this).

---

## 2. Material Forks

### Fork 1 (#935): Caching & validator strategy for rewritten review HTML (and the go-live reverse case)

- **Pick: Strip conditional request headers before `env.ASSETS.fetch`, delete `etag` (and `last-modified`), and set `cache-control: no-store` on rewritten HTML in `lens-review-worker.mjs`. No go-live change.**
  - **Why:**
    1. **Pre-review -> review-on:** Pre-review static HTML is served with Cloudflare's default `Cache-Control: public, max-age=0, must-revalidate` and `ETag: "<hash>"`. Per RFC 9111 §5.2.2.1–5.2.2.2, the browser must revalidate on the next navigation by sending `If-None-Match: "<hash>"`. Stripping `If-None-Match` and `If-Modified-Since` before `env.ASSETS.fetch` guarantees `env.ASSETS.fetch` returns `200` with the full HTML body instead of `304`, so `lens-review-worker.mjs` rewrites and returns `200` with the Lens scripts and `Cache-Control: no-store`.
    2. **Review-on -> review-off / go-live (reverse case):** Because every review-mode HTML response carries `Cache-Control: no-store` and no `ETag`/`Last-Modified`, RFC 9111 §5.2.2.5 forbids browsers and shared caches from storing the review-mode HTML at all (and also suppresses Chrome BFCache retention of the review document). When `turnReviewModeOff` (`deploy-core.ts:3605–3632`) restores `media-worker.mjs` / `upload-worker.mjs` (routing HTML back to direct static assets), no browser holds a cached review-mode copy to revalidate — neither on `workers.dev` nor on `canonical_host`. **Go-live needs no cache purge, no HTML mutation, and no extra step.**
    3. **Wrapper/CSP updates during review:** If `lens-review-worker.mjs` or `review-csp-contract.ts` changes (e.g., landing #939 while site HTML is unchanged), browsers immediately receive the updated CSP/scripts without hard-reloading.
    4. **Minimalism:** ~8 lines total in `lens-review-worker.mjs`, zero new state, zero parsing.
  - **Cost:** Rewritten HTML in temporary staging review mode is always served `200` instead of `304` (small marketing-site HTML documents, handful of reviewers). Non-HTML assets (`/_assets/*`, media) remain cached normally. Does not retroactively clear browsers that already cached a review-mode page from the *old* buggy wrapper before this fix (consistent with signpost: new walks and builds only, no migration of live state).
- **Rejected options:**
  - *Option 1b — Salt/rewrite `ETag` (e.g., `W/"review-<hash>"`) and implement 304 matching in `lens-review-worker.mjs`, keeping `public, max-age=0, must-revalidate`*:
    - Rejected because: (a) a static salt re-introduces stale-cache bugs whenever `lens-review-worker.mjs` or `review-csp-contract.ts` changes without HTML changing (such as #939), forcing wrapper-version hashing into the ETag; (b) requires correct RFC 9110 §8.8.3.2 / §13.1.2 `If-None-Match` list/wildcard/weak-tag comparison in user code (~25+ lines); (c) lets review HTML (with relaxed CSP and review scripts) sit in browser disk cache and shared proxies (`public`), relying on strict `must-revalidate` compliance everywhere.
  - *Option 1c — Strip `If-None-Match` and `etag` without setting `Cache-Control: no-store`*:
    - Rejected because Cloudflare Static Assets' `Cache-Control: public, max-age=0, must-revalidate` (or heuristic caching without validators) could still allow a cache/BFCache entry to be stored without solving review-on -> review-off cleanly; `no-store` is the canonical RFC 9111 mechanism to forbid storage outright.
  - *Option 1d — Add a Cloudflare zone cache purge or HTML timestamp/comment bump in `turnReviewModeOff` / `runGoLive`*:
    - Rejected because Cloudflare zone cache purge does not clear *browser* HTTP caches (where #935 happens) and does not even apply to `workers.dev` (no zone). Removing cacheability at the review wrapper solves both transitions at the single layer that owns the invariant.
- **Evidence:**
  - Tier 1 (code): `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` (`default.fetch`, 2026-11-28), `scripts/deploy-core.ts` (`probeReviewWidget`, `turnReviewModeOff`, `verifyServedCsp`, 2026-11-28), `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` (`renderHeaders`, `checkHeadersRegion`, 2026-11-28).
  - Tier 1 (local `workerd` observation): Miniflare `compatibilityDate: "2026-09-01"` run on 2026-11-28 confirming `env.ASSETS.fetch` returns `public, max-age=0, must-revalidate`, strong `etag`, and `304` with `content-type: text/html; charset=utf-8` on matching `If-None-Match`, and confirming `new Response(html, response)` + `HTMLRewriter.transform` preserves `etag` and `cache-control` and passes `304` through.
  - Tier 2 (outside standards/docs): Cloudflare Workers Static Assets docs (default `Cache-Control: public, max-age=0, must-revalidate`, strong ETag, native `If-None-Match` -> `304` evaluation in `env.ASSETS.fetch`, checked 2026-11-28); RFC 9111 (HTTP Caching, June 2022) §5.2.2.1 (`max-age`), §5.2.2.2 (`must-revalidate`), §5.2.2.5 (`no-store`); RFC 9110 (HTTP Semantics, June 2022) §13.1.2 (`If-None-Match`), §15.4.5 (`304 Not Modified`); WHATWG Fetch Standard (`new Response(body, init)` copies status and headers from a `Response`-like `init`).
- **Pitfalls & removals:**
  - *Pitfall:* A site's foreign per-route `_headers` rule sets `Cache-Control: public, max-age=3600` on an HTML path (e.g., `/about`, which `write-policy.ts` `pathProvablyDisjointFromAssets` allows). Before review mode, the browser won't revalidate for an hour. *Removal:* Framework-built sites never emit HTML `Cache-Control`; document as an out-of-band assumption (the review wrapper cannot force a browser that refuses to contact the server to revalidate).
  - *Pitfall:* `new Request(request, { headers })` or cloning a non-GET/HEAD request with a body could fail if body is consumed/invalid. *Removal:* Only construct the header-stripped request when `(request.method === 'GET' || request.method === 'HEAD') && (request.headers.has('if-none-match') || request.headers.has('if-modified-since'))`, matching `fullAssetRequest` in `media-range.mjs:91–100`.
  - *Pitfall:* `HEAD` requests on HTML must emit the same `no-store` and absent `etag` as `GET`. *Removal:* Keep `HEAD` flowing through the HTML header mutation (already true on `main`, verified in local `workerd`) and assert it in the workerd test.

---

### Fork 2 (#935): Upfront conditional-header strip vs. 304-only retry, and whether `probeReviewWidget` checks cache headers

- **Pick: Strip `if-none-match` and `if-modified-since` upfront on conditional GET/HEAD before `env.ASSETS.fetch` (after `isMediaPath`), and prove the header/304 invariant in a deterministic local `workerd` test — do not add cache-header assertions to `probeReviewWidget` or `deploy-log.schema.json`.**
  - **Why:**
    1. **Upfront strip vs. 304-only retry:** Media paths are already short-circuited by `if (isMediaPath(pathname)) return serveMediaRange(request, env)` (`lens-review-worker.mjs:33`), so media keeps its own path. Fingerprinted assets under `/_assets/*` carry `max-age=31536000, immutable` (`write-policy.ts:82–83`), so browsers do not send conditional requests for them on normal navigation. That leaves only small unhashed static files (e.g. `favicon.ico`) in temporary staging review receiving `200` instead of `304`. In return, upfront stripping avoids a 2-fetch retry branch, keeps the wrapper linear (~6 lines), and does **not** rely on Cloudflare always emitting `content-type: text/html` on `304` (RFC 9110 §15.4.5 makes `Content-Type` optional on `304`).
    2. **No `probeReviewWidget` schema churn:** `deploy-core.ts:2758` (`assertReviewWrapperMatchesKit`) already proves the deployed consumer runs the byte-exact kit wrapper. Adding cache-header assertions to `probeReviewWidget` would widen `VerifiedReviewProbe` in `contracts.ts` and `deploy-log.schema.json` (`additionalProperties: false`) and force updating every mock `fetch` fixture in `deploy-core.test.ts:1940–2100` for an invariant owned and provable at the workerd kit boundary.
  - **Cost:** Unfingerprinted non-HTML assets outside media and `/_assets/*` skip 304 during review mode; a hypothetical external Cloudflare Transform Rule stripping `no-store` on `workers.dev` would not be caught by `probeReviewWidget` (low likelihood: `workers.dev` is not behind a zone's Transform Rules).
- **Rejected options:**
  - *Option 2b — Call `env.ASSETS.fetch(request)` first; if `status === 304` and (`contentType` is empty or `text/html`), re-fetch without conditional headers*:
    - Rejected because it adds branching + a second `ASSETS.fetch` round-trip for every pre-review cached HTML page (and if a browser did not doom the old cache entry, on every visit), solely to save 304s on unhashed non-HTML files in temporary staging review.
  - *Option 2c — Extend `probeReviewWidget` and `deploy-log.schema.json` to assert `cache-control: no-store` and absent `etag`*:
    - Rejected as redundant with `assertReviewWrapperMatchesKit` + a real `workerd` boundary test; adds schema/type/fixture surface violating "lean towards reducing complexity and reducing the lines of code".
- **Evidence:**
  - Tier 1 (code): `lens-review-worker.mjs:32–36`, `media-range.mjs:91–100`, `deploy-core.ts:591–604, 2646–2687`, `deploy-log.schema.json:337–350`, `test/media-range.test.ts:110–114` (already boots both `lens-review-worker.mjs` and `media-worker.mjs` against real `ASSETS` in Miniflare).
  - Tier 2 (outside): RFC 9110 §15.4.5 (`Content-Type` is optional on `304`).
- **Pitfalls & removals:**
  - *Pitfall:* Unit test at `deploy-core.test.ts:1670` asserts `expect(await workerModule.default.fetch(request, { ASSETS: { fetch: async () => nonHtml } })).toBe(nonHtml)`. *Removal:* Stripping conditional headers on `request` still returns `response` (`nonHtml`) verbatim when `!contentType.toLowerCase().includes('text/html')`, so that test stays green.

---

### Fork 3 (#939): Shape of the partner-logo `img-src` CSP requirement

- **Pick: Add a fifth request kind (`'image-element'`) to `REVIEW_REQUEST_KINDS` and `REVIEW_CSP_REQUIREMENTS` in `integrations/lens/review-csp-contract.ts` (`requiredSource: REVIEW_API_ORIGIN`, `baseDirective: 'img-src'`, `directiveChains: [['img-src', 'default-src']]`), and add the matching closed `oneOf` branch in `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`.**
  - **Why:**
    1. **Fits the contract's exact data model with zero logic changes:** In `review-csp-contract.ts:12–40, 211–228, 262–279`, every entry in `REVIEW_CSP_REQUIREMENTS` owns one `requiredSource`, one `baseDirective` (used when falling back from `default-src`), and its `directiveChains`. `evaluate`, `reconcilePolicy`, `evaluatePolicyOccurrences`, `lens-review-worker.mjs`, and `probeReviewWidget` all iterate `REVIEW_REQUEST_KINDS` generically. Adding `'image-element'` requires **zero** code changes to `reconcilePolicy`, `evaluate`, `lens-review-worker.mjs`, or `deploy-core.ts`!
    2. **Name alignment:** `'image-element'` matches the existing DOM/CSP naming convention (`'script-element'`, `'stylesheet-element'`, `'api-connection'`, `'inline-style'`).
    3. **Single home per fact:** Both serving-time reconciliation (`lens-review-worker.mjs`) and staging proof (`probeReviewWidget`) automatically enforce `img-src` from the same contract, while `effective-policy.ts:177` (`reviewGrantFindings`) already flags `REVIEW_API_ORIGIN` in `img-src` if it ever leaks into a production policy.
  - **Cost:** Updates required in `deploy-log.schema.json` (+12 lines for the 5th `reviewCspVerdict` `oneOf` variant) and in test expectations (`integrations/tests/lens.test.ts`, `.claude/skills/dev-cf-workers-deploy/test/review-csp-cases.ts`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`).
- **Rejected options:**
  - *Option 3b — Attach `['img-src', 'default-src']` as a second chain inside `api-connection` (like `inline-style` has two chains)*:
    - Rejected because `reconcilePolicy` (`review-csp-contract.ts:272–274`) appends `${requirement.baseDirective}` when `governing.name === 'default-src'`. `inline-style`'s two chains share one `baseDirective: 'style-src'`, whereas `connect-src` and `img-src` have **different** base directives. Merging them would force refactoring `REVIEW_CSP_REQUIREMENTS` to per-chain `baseDirective`, changing `deploy-log.schema.json`'s `api-connection` tuple length (`minItems: 1` -> `2`), updating all the same tests anyway, and producing a misnamed composite verdict (`api-connection` failing for an `img-src` block). Strictly more complex for zero benefit.
  - *Option 3c — Special-case `img-src` directly inside `lens-review-worker.mjs` without changing `review-csp-contract.ts`*:
    - Rejected: violates "one home per fact", duplicates CSP parsing/rewriting, and leaves `probeReviewWidget` blind to `img-src` regressions.
  - *Option 3d — Change `tamdoma/lens` widget to fetch the logo via `fetch()` and render as `blob:`/`data:`*:
    - Rejected: cross-repo change in `tamdoma/lens`, and strict `img-src 'self'` blocks `blob:` and `data:` anyway — the Lens API proxy (`/public/partners/:partnerId/logo`) was specifically designed so reviewed sites whitelist `REVIEW_API_ORIGIN` in `img-src` (`docs/widget.md:127–130`).
- **Evidence:**
  - Tier 1 (code): `integrations/lens/review-csp-contract.ts:8–40, 211–279` (2026-11-28), `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json:417–480` (2026-11-28), `.claude/skills/_shared/libraries/csp/effective-policy.ts:177–209` (2026-11-28), `/home/ivan/Work/infra/tamdoma/lens/workers/widget/src/widget-js.ts:205–211`, `workers/widget/src/widget-css.ts`, `workers/api/src/handlers/publicSessionExchange.ts:14–17, 76`, `workers/api/src/handlers/publicPartnerLogo.ts:9–35`, `docs/widget.md:62–65, 127–130` (2026-11-28).
- **Pitfalls & removals:**
  - *Pitfall:* Three existing cases in `.claude/skills/dev-cf-workers-deploy/test/review-csp-cases.ts` used `img-src` as an "unrelated" directive:
    - `multiple-enforced-policies` (line 128: `img-src 'none'`)
    - `already-reconciled` (line 146: `img-src 'none'`, `expectedAllowed: true`)
    - `comma-bearing-meta-source-path` (line 174: `img-src https://cdn.example/assets/a,b`, `expectedAllowed: true`)
    Leaving those as `img-src` without updating them will break tests or weaken the "untouched unrelated directive" assertion. *Removal:* Update `allowedPolicy` to include `img-src ${REVIEW_API_ORIGIN}` (or keep `already-reconciled` testing an actually unrelated directive like `font-src 'none'`), keep an explicit `img-src 'none'` / `img-src 'self'` test case, and move the comma-bearing untouched-path check or assert `img-src https://cdn.example/assets/a,b ${REVIEW_API_ORIGIN}` + pre-reconcile refusal as appropriate.
  - *Pitfall:* Hardcoded verdict counts and lists in tests: `integrations/tests/lens.test.ts:217` (`toHaveLength(8)` -> `10`), `deploy-core.test.ts:1976` (`failing_request_kinds` JSON string), `deploy-core.test.ts:2152` (`verdicts` length `4` -> `5`). *Removal:* Update all three alongside `deploy-log.schema.json` and add an invalid-chain check for `'image-element'` in `deploy-core.test.ts:2245`.
  - *Pitfall:* `deploy-log.schema.json` has `additionalProperties: false` and closed `oneOf` on `$defs.reviewCspVerdict`; forgetting to update it causes `runReviewDeploy` to fail schema validation at runtime. *Removal:* Schema update is part of the same change, verified by `deploy-core.test.ts:2149, 2245`.

---

### Fork 4 (Split): One leaf or two?

- **Pick: Two independent leaves under this one issue.**
  - **Leaf 1 (`#935` — review HTML cache/validator bypass):**
    - Production file: `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`
    - Tests: local `workerd` boundary test (extending `media-range.test.ts`, which already boots `boots.review` and `boots.media` on the same staged `index.html`, or a small sibling workerd test) + wrapper unit test in `deploy-core.test.ts`.
  - **Leaf 2 (`#939` — partner logo `img-src` CSP requirement):**
    - Production files: `integrations/lens/review-csp-contract.ts`, `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
    - Tests: `integrations/tests/lens.test.ts`, `.claude/skills/dev-cf-workers-deploy/test/review-csp-cases.ts`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, plus a `reviewGrantFindings` case for `img-src` + `REVIEW_API_ORIGIN` in `.claude/hooks/tests/csp-effective-policy.test.ts` (confirming production leak refusal).
  - **Why:** They are **two independent outcomes** with **zero shared production files**, different root causes (HTTP 304/ETag caching vs. CSP `img-src` directive contract), different urgencies (functional toolbar blocker vs. cosmetic logo), and different verification boundaries (`workerd` `env.ASSETS` HTTP exchange vs. CSP evaluator/reconciler/JSON schema). Neither needs a line of the other to compile, pass, or deliver value. Keeping them separate gives each leaf a tight diff and prevents schema/case churn in #939 from blocking #935 (or workerd test nuance in #935 from blocking #939).
  - **Cost:** Both leaves touch `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (disjoint line regions: ~1670 for #935 vs. ~1976–2260 for #939), so merging sequentially avoids any merge friction; two small verify/merge turns instead of one.
- **Rejected option:**
  - *Option 4b — One combined leaf for both #935 and #939*:
    - Viable given the small total production diff (~25 lines across 3 files) and shared delivery bundle (`REVIEW_WRAPPER_FILES`), and avoids two runs of `deploy-core.test.ts`. Rejected as default because the two outcomes are genuinely independent invariants; if the coordinator prefers minimizing merge-turn overhead over leaf independence, collapsing to one leaf has low risk because the production file sets are disjoint.
- **Evidence:** Tier 1 (code): file ownership audit across `lens-review-worker.mjs`, `review-csp-contract.ts`, `deploy-log.schema.json`, `deploy-core.ts:583`, and all six test files (2026-11-28).

---

## 3. Deterministic proof boundary (no live Cloudflare mutation)

- **For #935:** Local Miniflare/`workerd` test using the existing `upload-review-miniflare` fixture (already running in `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts`, which boots both `boots.media` [assets-first HTML = review-off] and `boots.review` [`lens-review-worker.mjs`, `run_worker_first: true` = review-on] against the same `dist/index.html`):
  1. Fetch `/index.html` from review-off (`boots.media.origin`) -> assert `200`, no Lens scripts, capture `rawEtag`.
  2. Fetch `/index.html` from review-on (`boots.review.origin`) with `If-None-Match: <rawEtag>` -> assert `200` (not `304`), both Lens scripts present, `cache-control === 'no-store'`, `etag === null`, `last-modified === null`.
  3. Fetch `HEAD /index.html` from review-on with `If-None-Match: <rawEtag>` -> assert `200`, `cache-control === 'no-store'`, `etag === null`.
  4. Re-fetch `/index.html` from review-off -> confirm `200`, clean HTML (and since review-on emitted `no-store` + no `etag`, a browser never stored a review-mode validator to send back).
- **For #939:**
  - `integrations/tests/lens.test.ts` + `.claude/skills/dev-cf-workers-deploy/test/review-csp-cases.ts` + `deploy-core.test.ts`: cover `default-src 'self'`, `default-src 'none'`, explicit `img-src 'self'` / `img-src 'none'`, absent `img-src` + absent `default-src` (unrestricted `[null]`), `reconcilePolicy` idempotence, `probeReviewWidget` refusal (`REVIEW_CSP_REFUSED` with `image-element`), and `deploy-log.schema.json` validation.
  - `.claude/hooks/tests/csp-effective-policy.test.ts`: confirm `reviewGrantFindings` flags `img-src` containing `REVIEW_API_ORIGIN` in a production policy.

---

## 4. Questions the chart does not ask (practitioner notes)

1. **Why does `review-csp-contract.ts` still require `'inline-style'` (`'unsafe-inline'`) when `tamdoma/lens/docs/widget.md:59–61, 130` says the widget no longer requires `unsafe-inline`?** Out of scope for #939 (do not remove it in this chart without verifying live widget runtime and historical reason in commit `ad4e4e5579`), but worth noting so nobody accidentally touches it here or assumes `review-csp-contract.ts` matches `docs/widget.md` verbatim.
2. **Existing consumer repos after this lands:** `runReviewDeploy` (`deploy-core.ts:2758`) halts `REVIEW_WRAPPER_MISMATCH` rather than re-copying the kit; a consumer repo whose `prep` predates this fix needs `prep` (or kit refresh) before its next `review_deploy`. Consistent with signposts ("new walks and builds only, no migration of live state"), just worth keeping explicit.
3. **Go-live origin boundary:** In standard `go_live`, users visit the custom domain (`canonical_host`), which has a separate browser cache partition from `workers.dev`. The reverse-case bug (stale review-mode HTML after review-off) primarily bites browsers revisiting `workers.dev` after `turnReviewModeOff` (e.g., staging verification or `workers_dev_post_go_live: keep_enabled`). Setting `Cache-Control: no-store` and deleting `etag` in `lens-review-worker.mjs` closes it on *all* origins automatically.
4. **No other Lens widget asset origins:** Verified across all of `tamdoma/lens/workers/widget/src/` (`widget-js.ts` and `widget-css.ts`): the widget loads only `widget-runtime.js`/`widget.js` (`REVIEW_SCRIPT_ORIGIN`), `widget.css` (`REVIEW_STYLESHEET_ORIGIN`), API JSON/uploads (`REVIEW_API_ORIGIN`), and the single partner logo `<img>` (`REVIEW_API_ORIGIN`). No external fonts, no `blob:`/`data:` image previews, no third-party partner hosts.
