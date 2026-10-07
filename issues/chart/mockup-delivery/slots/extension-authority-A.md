# extension-authority: A view (written before reading B)

Evidence (framework HEAD 09f8b8047, Lens HEAD 84f6433a3):
- Lens is already single-sourced internally: MOCKUP_CONTENT_TYPES (packages/shared/src/mockupPath.ts:5-23) feeds the API validator (workers/api/src/handlers/mockups.ts:85) and the serving worker (workers/mockups/src/index.ts:126). It is published at runtime, unauthenticated route GET /v1/openapi.json (v1Routes.ts:61), as `x-allowed-extensions` (openapi.json:1727), with a drift test (tests/unit/v1-openapi-drift.test.ts:50-56). The per-file size is env config (wrangler.toml:29,63) and appears only in prose (openapi.json:1717).
- Framework has three kinds of lists:
  - Policy (what a mockup may contain): kit/contracts.md:44, variant-builder.md:84, variant-planner.md:207, integrations/lens/shared.ts:576-581 (+ README:141), review-variants.mjs:46 (deny list .otf .ttf .eot, which contradicts contracts.md allowing .ttf).
  - Serving MIME maps: static-http.mjs:12-19 (already has mp4/webm, lacks .vtt), verify-variant-parity.ts:38-42 (partial).
  - Unrelated scopes: check-font-delivery.ts:35 (fonts only), media-asset-preparation.md:144 (prep image allowlist), dev-cf-workers-deploy unchanged-output.ts:103 (site deploy).
- Node v26 runs .ts imports from .mjs, so one .ts module can feed both .ts and .mjs consumers.

Proposed options:
- O1 (recommended) One framework module (e.g. integrations/lens or _shared) exporting the mockup asset type map (extension -> MIME) and per-file bound. Lens pre-validation, static-http, verify-variant-parity and review-variants import it. Prose names the module instead of copying the list. Lens doctor reads deployed Lens `x-allowed-extensions` and fails before upload naming any framework type Lens lacks. A framework test asserts the module equals the Lens repo's set when both repos are present is not possible in a consumer, so the runtime doctor check is the skew guard.
- O2 Lens is the only authority: framework fetches /v1/openapi.json each publish and uses it as the policy. Cost: producer prompts and local review run before Lens is reachable, need offline fallback (forbidden) or still need a local list.
- O3 Patch every list. Cost: the next type repeats #129.

Size: Lens limit is env, not machine-readable. Add `x-max-file-bytes` to the mockup publish schema generated from the configured value (needs a runtime handler since openapi.json is static), or keep framework constant and prove at doctor via a boundary probe. Lean: expose it in /v1/schema or a small /v1/mockups/limits read; doctor compares.
