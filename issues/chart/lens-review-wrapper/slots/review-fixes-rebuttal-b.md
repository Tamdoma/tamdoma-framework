# Rebuttal B: fork review-fixes

Slot B, 2026-11-28. Disagreements only.

## D1. Item 2: strip unconditionally, no GET/HEAD guard

Point: C strips only for GET/HEAD when a conditional header is present, to avoid rebuilding a request with a body.

Evidence: T3, Fetch standard `new Request(input, init)`: the new request takes the input's body when `init` has none, so `new Request(request, { headers })` forwards a POST body unchanged. T2, `media-range.mjs` `fullAssetRequest` builds from `request.url` and drops the body, which is why it only suits GET/HEAD. The wrapper does not need that shape. Not run here.

Consequence if built as C: two extra conditions in the handler that guard a failure `new Request(request, …)` does not have. If the leaf wants proof, the existing upload POST case in `upload-review-rejection.test.ts` exercises a body through the wrapper.

## D2. Item 3: `no-store` alone, keep the etag

Point: C sets `no-store` and also deletes `etag`.

Evidence: T3, RFC 9111 section 5.2.2.5: a `no-store` response is not stored, so its validator is never sent back. T1, my workerd run on 2026-11-28: the etag only causes harm through a stored copy.

Consequence if built as C: one line and one test assertion for a state `no-store` already makes unreachable. Small cost, but it is the kind of addition the signposts say to leave out.

## D3. Pitfall line on `createFixtureRoot` is half right

Point: "the existing tests stage `dist` by hand" is true for `media-range.test.ts` (`stageAssets`, line 50) only. `upload-review-rejection.test.ts:61` serves `path.join(FIXTURE, "dist")` from the fixture copy, which has no `dist`.

Evidence: T2, both files read 2026-11-28. T1, my first workerd run with that same path returned 404 for `/`.

Consequence: a leaf that copies the boot from `upload-review-rejection.test.ts` gets an empty site and a #935 test that fails for the wrong reason. The brief should name `stageAssets` in `media-range.test.ts` as the staging to reuse.

## Conceded

- Item 1: strip `if-modified-since` too. One header name, and it removes the dependency on what ASSETS ignores today.
- Item 4: `image-element`. It matches `script-element` and `stylesheet-element`.
