# Design: review-html-no-store

## Binding decisions, verbatim

### Review wrapper fixes (/home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-review-wrapper/forks/review-fixes.md, `## Taken`)

A's pick under full autopilot (operator words 2026-11-28 "Full Autopilot Mode."), not operator words: 1a, 2a, 3a.

1a. The wrapper removes `if-none-match` and `if-modified-since` from the request it sends to `env.ASSETS` (unconditionally, non-media paths, `new Request(request, { headers })`), and the rewritten HTML response carries `cache-control: no-store` and no `etag`. Go-live gets no step of its own. Reason: the forward case is the conditional request reaching ASSETS, the reverse case is a stored review copy holding the asset's validator; stripping both conditional headers removes every conditional request to ASSETS (signpost 1a, remove the cause), `no-store` keeps any review copy from being stored, and deleting the copied strong `etag` removes a validator that claims the changed body equals the asset (RFC 9110 §8.8.3.2, C). Rejected: refetch on HTML 304 (relies on a 304 content type, optional per RFC 9110 §15.4.5); rewriting the etag and matching in the wrapper; purge or hash bump at go-live (does not reach browser caches); cache-header checks in `probeReviewWidget` (the kit byte-match `assertReviewWrapperMatchesKit` plus a workerd test already own it); a GET/HEAD guard (withdrawn by C). Standing dissent: B holds the `etag` deletion redundant under `no-store` (rebuttal D2). Cost accepted: during review mode unhashed non-HTML files lose 304s; browsers holding a review copy from the old wrapper keep it until that page changes (signpost 4a).

Binding avoidance mechanisms: the leaf's proof is a workerd test through the real wrapper and real ASSETS, staging assets the way `media-range.test.ts` `stageAssets` does, never the empty fixture `dist`; the test asserts behavior (conditional GET returns 200 with both Lens scripts; rewritten HTML is `no-store` with no `etag`), not header text copies.

2a. A fifth request kind `image-element` in `REVIEW_REQUEST_KINDS` and `REVIEW_CSP_REQUIREMENTS`: `requiredSource: REVIEW_API_ORIGIN`, `baseDirective: 'img-src'`, `directiveChains: [['img-src', 'default-src']]`, plus its branch in `data/deploy-log.schema.json` `reviewCspVerdict`. Reason: the contract is a table that reconcile and the deploy check already iterate, so one row reaches both with no new code path (one home per fact). Rejected: widget-side `data:`/`blob:` logo (still needs `img-src`, other repo); a second chain inside `api-connection` (different base directive, misnamed verdict); site adds the origin itself (refused by `reviewGrantFindings`, and #939 keeps production CSP Lens-free). Name `image-element` (A,C; B conceded).

Binding avoidance mechanisms: test cases that use `img-src` as an unrelated directive move to another directive and an explicit `img-src` case stays; a deploy-log schema validation over a five-verdict proof catches a missed schema branch.

3a. Two parallel leaves under one issue `lens-review-wrapper`: `review-html-no-store` (#935) and `review-image-kind` (#939); no `blocked-by` between them. Reason: different causes, disjoint production files, the cosmetic #939 test churn cannot hold back #935 (B,C). Rejected: one leaf (A's map; withdrawn after B and C). Both leaves carry both identities in `sources` (one completion owner).

### Session signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-review-wrapper/forks/signposts.md, verbatim copy of the session original, `## Taken`), the parts that bind this leaf

A's picks under full autopilot, not operator words.

- 1a carried values: one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures and recorded output, live runs only where a fixture cannot hold the defect; new walks and builds only, no migration of live state.
- 4a: framework fixes reach new builds and walks; repairing a consumer's live state is consumer work.
- 5a: done-criteria run over recorded responses or local wrangler/workerd; no live change.
- 6a: every fork checks main first (checked: both defects present at a1eaa34974; the touched files are unchanged on origin/main 2026-11-28).
- Excluded here: 2b, 3a, 7a, 8a, 9a (session split, report triage, recorded prompts, consumer checkouts, chart order) do not touch this leaf.

Operator words for the whole handed list (INTAKE.md `## Source: operator door message 2026-11-28 (switch-on)`): "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance."

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: every done-criterion is mechanical with one right answer; no model choice is involved. The cheapest sufficient test that catches the defect is the real wrapper over real `ASSETS` in local workerd, because the defect lives in how `env.ASSETS` answers a conditional request; the fake `ASSETS` in `test/deploy-core.test.ts` returns whatever the test hands it and cannot hold it. The existing Miniflare harness (`test/media-range.test.ts` `bootWorker` and `stageAssets`, fixture `test/fixtures/upload-review-miniflare`) is reused, not extended into machinery; the leaf adds its cases to `media-range.test.ts`, which already boots the review wrapper (`boots.review`) and review-off media worker (`boots.media`); a non-HTML asset for criterion 3 is staged by the test alongside `index.html`. A sibling file would not run in `test:cf-workers-deploy`, which lists files one by one (B). The proof assets are staged with `stageAssets`, never served from the fixture copy's `dist`, which `createFixtureRoot` skips (B). Criteria 1 and 2 are bug fixes and show red on the base first. No browser, no live Cloudflare call, no paid launch. Browser storage under `no-store` is a standard property (RFC 9111 §5.2.2.5) and stays unproven by a browser run, stated in the report.

Decision 2a and the `review-image-kind` leaf's surfaces are excluded here: this leaf does not touch `integrations/lens/review-csp-contract.ts` or `deploy-log.schema.json`.

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` (`fetch`)
- `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` (the only test file this leaf edits; leaf `review-image-kind` does not touch it)

Literal interfaces: the wrapper's default export `fetch(request, env)` and its named exports `RUNTIME_URL`, `WIDGET_URL`, `reconcilePolicy` stay. Headers removed from the request to ASSETS: `if-none-match`, `if-modified-since`. Headers on the rewritten HTML response: `cache-control: no-store` set, `etag` removed; every other copied header (including `content-security-policy`, reconciled as today) stays.

State and preconditions the change alters, and their consumers:
- The request to `env.ASSETS` loses its conditional headers. Consumers: Workers static assets (answers 200 with the body instead of 304, observed at charting); `serveMediaRange` is reached before the strip and keeps `If-Range` and `Range` (media tests in `media-range.test.ts` stay green). Non-HTML responses are returned as ASSETS gives them; they lose 304s only while review mode is on (cost accepted in the decision).
- The rewritten HTML loses `etag` and gains `no-store`. Consumers: `deploy-core.ts` `probeReviewWidget`, `verifyServedCsp` and `inspectReviewDocument` read status, `content-type`, scripts and CSP only (checked at charting); `test/deploy-core.test.ts` wrapper unit cases use a fake `ASSETS`. Checked at leaf review (B, C, 2026-11-28): no `deploy-core.test.ts` case asserts `etag` or `cache-control` on wrapper output, so this leaf does not edit `deploy-core.test.ts`.
- Consumers get the new wrapper through `runPrep` `installReviewWrapper`; `runReviewDeploy` `assertReviewWrapperMatchesKit` halts on drift, so a consumer whose prep predates the fix re-runs prep. No migration (signpost 4a).

Exclusions with owners:
- `integrations/lens/review-csp-contract.ts`, `deploy-log.schema.json`: leaf `review-image-kind`.
- Go-live (`turnReviewModeOff`, `runGoLive`): no change, by decision 1a.
- Browsers already holding a review copy from the old wrapper: not migrated (signpost 4a).
- `test/upload-review-rejection.test.ts` serving the empty fixture `dist` (chart finding): recorded only, not repaired here and not used as proof.
- Request bodies: `new Request(request, { headers })` keeps method and body (Fetch standard); static assets ignore a body, so no criterion covers it (B, C leaf review).

Dependencies: none.
