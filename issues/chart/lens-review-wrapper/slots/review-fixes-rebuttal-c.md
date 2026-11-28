# Rebuttal C: fork review-fixes

1. **Where slots differ #3 — keep `reviewResponse.headers.delete('etag')` alongside `cache-control: no-store` (disagree with `no-store` alone).**
   - **Evidence:** Tier 1 (local `workerd` observation, 2026-11-28): `new Response(html, response)` + `HTMLRewriter.transform` leaves the raw static asset's strong `etag` byte-identical on the rewritten HTML. Tier 2 (RFC 9110 §8.8.3.2, June 2022): a strong ETag asserts byte-for-byte representation equivalence; leaving the un-rewritten asset's strong ETag on HTML whose body and `Content-Security-Policy` header changed is an invalid validator on the wire even with `no-store`.
   - **Consequence if built with `no-store` alone:** Clean static HTML and Lens-injected review HTML emit the exact same strong ETag. Any intermediary or client that overrides/ignores `no-store`, any future change relaxing `no-store` (e.g. to `no-cache`), or any operator/tool inspecting `ETag` sees the two representations as identical. Deleting `etag` is one line with zero complexity.

2. **Factual correction on Q1 line 19 & withdrawal of C's guard in Where slots differ #2.**
   - **Evidence:** Tier 1 (code, `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs:91–100`, 2026-11-28): `fullAssetRequest` does not check GET/HEAD or header presence; it rebuilds the request unconditionally. Tier 1 (local `workerd` probe, 2026-11-28): `new Request(request, { headers })` handles `POST /_uploads` with a `Uint8Array` body (the shape in `test/upload-review-rejection.test.ts:93–106`) cleanly without error.
   - **Consequence:** No consequence to building (A,B)'s simpler unconditional strip; C withdraws the GET/HEAD + presence guard in favor of unconditional stripping with `new Request(request, { headers })`.
