# Brief: mockup-type-authority

## What
The framework holds one .ts copy of Lens `MOCKUP_CONTENT_TYPES` (extension to MIME) recording the Lens source revision it was taken from, plus the per-file limit raised to 25 MiB (`LENS_MOCKUP_MAX_FILE_BYTES`, `integrations/lens/shared.ts:579`). Every framework mockup type consumer reads it or points to it: upload pre-validation (`shared.ts:576-581`), mockup MIME maps (`static-http.mjs:12-19`, `verify-variant-parity.ts:37-42`), generic admission in `review-variants.mjs` (its .ttf/.otf/.eot ban at :46 replaced by the shared rule) and producer prose (design-create-mockup `kit/contracts.md:44,75`, `prep/variant-planner.md:207`, `build/variant-builder.md:84`, `integrations/lens/README.md:141`). A release check fetches the Lens type source at the recorded revision explicitly and compares extension and MIME content semantically. Doctor and the upload command read live Lens `/v1/schema` and stop before any upload or prune when Lens lacks a type or limit the copy needs, naming the missing item and saying to deploy Lens first. A failed, denied or malformed discovery names URL, status and response and leaves support unknown, with no stale fallback.

It consumes the deployed Lens leaf mockup-limits-and-types (another repo) through readiness input LENS_MOCKUP_TYPES_REVISION: the Lens revision whose type map, 25 MiB limit and readable `/v1/schema` this copy pins. It produces the type copy and the 25 MiB constant consumed by video-intake-optimizer, mockup-video-delivery and site-media-publisher.

## Why
GitHub Tamdoma/tamdoma-framework#129 and #123: eleven divergent type lists let mockups use .mp4 while the Lens upload path rejects it. The operator ruled that Lens owns the list, the framework keeps one pinned offline copy, and no mockup is ever half uploaded.

## Done-criteria
1. The framework copy lists the same extension-to-MIME pairs as Lens `packages/shared/src/mockupPath.ts` at LENS_MOCKUP_TYPES_REVISION, including `.mp4`, `.webm` and `.vtt` (text/vtt), and records that revision.
2. Upload pre-validation, static-http, variant parity and review-variants admit and type a `.vtt`, an `.mp4` and a `.ttf` file from the copy, and refuse a `.exe` naming the shared rule. No other mockup extension list remains in those consumers.
3. Upload pre-validation accepts a 26,214,400-byte file and refuses a 26,214,401-byte file before any network call.
4. The release check run against the recorded revision passes. Run against a copy with one MIME changed, it fails naming the extension. Reordering entries or changing prose does not fail it. It fetches by exact revision and never reads a neighboring Lens checkout.
5. Doctor run live against production Lens with `LENS_PROJECT_API_KEY_PROD` (the retained Lens Upload Verification project) reports that Lens supports every type and the limit in the copy (A,B).
6. Given a recorded `/v1/schema` response lacking `.vtt`, doctor and upload stop before any upload or prune and say which type is missing and to deploy Lens first. Given a 403 or a malformed body, they report URL, status and response and leave support unknown. Extra Lens types or a larger Lens limit pass without widening the framework copy.
7. Upload of a set containing a refused file stops before any network call, so it uploads nothing and prunes nothing. Proven offline with no Lens write (A,B).
