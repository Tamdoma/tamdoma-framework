# Design: review-image-kind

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

Interpretation for this leaf: every done-criterion is mechanical with one right answer; no model choice is involved. The cheapest sufficient tests are the contract's own unit tests (`integrations/tests/lens.test.ts`), the shared case table `test/review-csp-cases.ts` that the connector and deploy tests already iterate, the deploy-core review CSP and deploy-log schema tests, and the existing fake-`ASSETS` case in `deploy-core.test.ts` ("review wrapper reconciles every enforced header and meta policy") that runs the installed wrapper over `REVIEW_CSP_CASES`, so the served header is covered without a workerd case (B). Criterion 1 is a bug fix and shows red on the base first. No browser, no live Cloudflare or Lens call, no paid launch. Hand-copied kind lists in tests (`expect(REVIEW_REQUEST_KINDS).toEqual([...])`, verdict counts, the `failing_request_kinds` literal) are rewritten so the expected values come from the contract or state the property (each kind evaluated once per policy), per the standing line against hand-copied lists; where a literal stays it names why.

Decision 1a and the `review-html-no-store` leaf's surfaces are excluded here: this leaf does not change the wrapper's request or response headers.

## Leaf architecture

Owned surfaces:
- `integrations/lens/review-csp-contract.ts` (`REVIEW_REQUEST_KINDS`, `REVIEW_CSP_REQUIREMENTS`)
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` (`$defs.reviewCspVerdict`)
- Tests: `integrations/tests/lens.test.ts`, `.claude/skills/dev-cf-workers-deploy/test/review-csp-cases.ts`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (leaf `review-html-no-store` edits none of these; this leaf does not edit `test/media-range.test.ts`)

Literal interfaces: new kind name `image-element`; requirement `{ requiredSource: REVIEW_API_ORIGIN, baseDirective: 'img-src', directiveChains: [['img-src', 'default-src']] }`; schema branch `request_kind: { const: "image-element" }`, `governing_directives` `minItems: 1`, `prefixItems: [{ enum: [null, "img-src", "default-src"] }]`, `items: false`, other properties as the `api-connection` branch.

State and preconditions the change alters, and their consumers:
- `REVIEW_REQUEST_KINDS` gains a kind. Consumers that iterate it: `reconcilePolicy` (wrapper, widens `img-src`), `evaluatePolicyOccurrences` (deploy-core review CSP check via `probeReviewWidget`; `verifiedReviewProbeValid` now also requires the image verdict), `ReviewCspVerdict` type and `GoverningDirectives`. The `satisfies Record<ReviewRequestKind, ...>` clause makes a missing row a typecheck failure. Open for the plan: list every other reader of `ReviewCspVerdict` or `request_kind` (for example `contracts.ts`, evidence types in `test/review-evidence-types.ts`, `_shared/libraries/csp/effective-policy.ts` `REVIEW_ORIGINS`) and confirm each accepts a fifth kind.
- `test/review-csp-cases.ts` cases that use `img-src` as an unrelated directive (`multiple-enforced-policies`, `already-reconciled`, `comma-bearing-meta-source-path`) change meaning: their expected output and verdicts now include the API origin in `img-src`. The unrelated-directive role moves to another directive (for example `font-src`), and explicit `img-src` cases cover criterion 1.
- `allowedPolicy` in `review-csp-cases.ts` stays without `img-src`: cases `request-specific-none`, `first-duplicate-directive-governs` and `meta-only-refusal` have neither `img-src` nor `default-src`, so `image-element` is unrestricted there and their outputs do not change (C). Cases that add `img-src` add the API origin in their own expected output.
- `deploy-core.test.ts` `successfulCspProof` has no `img-src` or `default-src`, so its `image-element` verdict is `[null]`; criterion 2 adds proofs governed by `img-src` and `default-src` and the invalid `["connect-src"]` rejection beside the existing invalid-chain checks (C).
- Production CSP: unchanged and not a criterion of this leaf, which changes neither `REVIEW_ORIGINS` nor `reviewGrantFindings`: `_shared/libraries/csp/effective-policy.ts` `reviewGrantFindings` already lists `REVIEW_API_ORIGIN` in `REVIEW_ORIGINS` and scans every directive, `img-src` included (checked at charting and leaf review, B, C).

Exclusions with owners:
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` request and response headers: leaf `review-html-no-store`. This leaf needs no wrapper code change: the wrapper calls `reconcilePolicy`.
- `inline-style` and its `'unsafe-inline'` source versus Lens `docs/widget.md`: not touched (chart finding, recorded only).
- Lens widget and API: not touched.
- Consumer live sites: not migrated (signpost 4a).

Dependencies: none.
