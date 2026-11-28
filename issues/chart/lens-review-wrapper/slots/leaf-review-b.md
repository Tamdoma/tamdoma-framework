# Leaf review B: lens-review-wrapper

Slot B, 2026-11-28, framework main `a1eaa34974`. Disagreements only. T1 = run, T2 = read in source.

## L1. Both leaves: done-criteria name test files

Point: `review-html-no-store` criteria 1 and 3 and `review-image-kind` criteria 1, 3 and 4 name test files in their proof lines (`test/media-range.test.ts`, `test/upload-review-rejection.test.ts`, `integrations/tests/lens.test.ts`, `test/review-csp-cases.ts`, `test/deploy-core.test.ts`, `.claude/hooks/tests/csp-effective-policy.test.ts`).

Evidence: `shapes.md` `## Preflight and validation`, second paragraph: the audit refuses a criterion naming a test file.

Consequence: the handoff audit refuses both briefs. Keep "own test in the existing workerd harness" in the criterion and move the file names to the design, which already lists them under owned surfaces.

## L2. review-html-no-store criterion 3: the POST clause cannot be observed, and its named proof passes for the wrong reason

Point: "a POST through the wrapper reaches `env.ASSETS` with its body (the existing upload review rejection case stays green)".

Evidence: T2, `upload-review-rejection.test.ts:61` serves `FIXTURE/dist`, which `createFixtureRoot` does not copy, and both cases assert only a status of 400 or more with no `"url"` in the body. T1, my 2026-11-28 run against that same path returned 404 for every request. Static assets do not echo a request body, so nothing in the response shows whether the body arrived.

Consequence: the implementer cannot prove the clause, and the cited test stays green even if the rebuilt request drops the body or throws into a 500. Rewrite to what is observable: a POST with a body through the wrapper answers the same status as the same POST answered before the change, and not a worker exception.

## L3. review-html-no-store criterion 2: the HEAD red-first claim was not observed

Point: "for GET and for HEAD … On the base commit it carries the asset etag (red first)".

Evidence: the readiness proof and all three maps ran GET only.

Consequence: likely true, but the implementer may find HEAD already differs on base (the wrapper reads `response.text()` of a bodiless response). Mark the HEAD half as "red first if base carries the etag, otherwise reported", or have the door run one HEAD before handoff.

## L4. review-image-kind criterion 1: one of the four inputs cannot be "not allowed before reconcile"

Point: "`evaluate(policy, 'image-element')` is not allowed before reconcile and allowed after, for each of these inputs", where the fourth input is a policy with neither `img-src` nor `default-src`.

Evidence: T2, `review-csp-contract.ts` `evaluate`: a kind with no governing directive is allowed (`directive === undefined || …`).

Consequence: the criterion cannot pass as written. Split it: the three restrictive inputs go from not allowed to allowed, and the fourth is allowed before and unchanged after.

## L5. review-image-kind criterion 3: "lacks the API origin after reconcile" cannot happen

Point: "a review deploy over a policy whose `img-src` lacks the API origin after reconcile is refused with `REVIEW_CSP_REFUSED` naming `image-element`".

Evidence: T2, `widenedSources` always adds the required source, so no reconciled policy lacks it. The existing refusal test (`deploy-core.test.ts`, "review widget probe prioritizes observed CSP refusal") feeds `probeReviewWidget` a served response whose policy was never reconciled.

Consequence: read literally, the implementer has no input that satisfies it. Rewrite as: a served review page whose enforced policy does not allow images from the Lens API origin is refused with `REVIEW_CSP_REFUSED` naming `image-element`.

## L6. Parallel leaves collide on the workerd test file, and "a sibling file" would not run

Point: both designs own "`test/media-range.test.ts` or one sibling test file".

Evidence: T2, `package.json:58` `test:cf-workers-deploy` lists test files one by one. A new sibling file is not in that list, and `package.json` is in neither leaf's ownership. If both leaves add a sibling, both edit the same `package.json` line.

Consequence: a sibling test never runs in the blocking check, or the two leaves conflict. Two fixes, pick one per leaf:

- `review-html-no-store`: drop "or a sibling". `media-range.test.ts` already boots the review wrapper (`boots.review`) and the review-off media worker (`boots.media`), which is everything criteria 1 to 3 need.
- `review-image-kind`: drop criterion 2. `reconcilePolicy` is pure, and the existing fake-`ASSETS` case in `deploy-core.test.ts` ("review wrapper reconciles every enforced header and meta policy") already runs the installed wrapper over `REVIEW_CSP_CASES`, which this leaf extends. The workerd run adds no failure that case misses, and it needs a staged `_headers` file in the shared `stageAssets`, which would put a CSP header on every response in the other leaf's cases. Dropping it leaves the two leaves with no shared file.

## L7. review-image-kind criterion 4 cannot turn red inside the leaf

Point: "`reviewGrantFindings` still flags `REVIEW_API_ORIGIN` in a production policy's `img-src`".

Evidence: T2, `effective-policy.ts` `reviewGrantFindings` reads `REVIEW_ORIGINS` and scans every directive. The leaf changes neither. The existing test covers `connect-src` (`csp-effective-policy.test.ts:246`), not `img-src`.

Consequence: the criterion adds a test for code the leaf does not touch, with no deliberate break available in its ownership. Move it to the design as a checked fact, or keep it and accept one new case in a file outside the leaf's cause.

## Resolved open item

`review-html-no-store` design, "confirm no `deploy-core.test.ts` case asserts the copied `etag` or `cache-control` on wrapper output": none does. A grep on 2026-11-28 finds `cache-control` in that file only in a `_headers` fixture string (line 2557) and no `etag`.
