# One allowed-extension list

## Question
Q1: Which single source defines allowed mockup asset types: the Lens server MOCKUP_CONTENT_TYPES, one framework constant, or each list patched?

### Carries
- forks/video.md Taken: admit .mp4, .webm and .vtt (text/vtt) across Lens, framework lists, static-http, inventory and site copier; per-file bound 25 MiB.

## Findings
- A F6.1: 11 divergent lists today.
- Round 8 exchange (2026-10-06): A view slots/extension-authority-A.md, B blind round slots/extension-authority-B.md, merged slots/extension-authority-merged.md (B rebuttal F1-F2 applied), rebuttal slots/extension-authority-rebuttal-B.md.
- Pending proof (B): read-only GET of production Lens /v1/schema returned HTTP 403 on 2026-10-06 (integrations/lens/config.yaml:21). Discovery access with the real consumer identity must be proven before handoff.

## Taken
Operator 2026-10-06: "1a | 2a | 3a |"

Reason (operator): one real list owned by Lens, offline design that always behaves the same, and no half-uploaded mockups.

- Lens MOCKUP_CONTENT_TYPES owns mockup extension-to-MIME admission. Framework holds one .ts copy recording its Lens source revision. Upload pre-validation (integrations/lens/shared.ts:576-581), mockup MIME maps (static-http.mjs:12-19, verify-variant-parity.ts:37-42), review-variants.mjs generic admission and producer prose (contracts.md:44,75, variant-planner.md:207, variant-builder.md:84, integrations/lens/README.md:141) read it or point to it. The review-variants .ttf/.otf/.eot ban (review-variants.mjs:46) is replaced by the shared rule. Font gate (check-font-delivery.ts:35, .otf refusal variant-planner.md:209) and photo copier (media-asset-preparation.md:142-149) keep their domain rules.
- Release check compares the copy's extension/MIME content with Lens at its recorded revision, fetched explicitly (never a neighboring checkout). Comparison is semantic, not order or prose.
- Lens /v1/schema adds the type map and effective limits (per-file from env exactly as upload resolves it, batch constants), keeping existing fields. Doctor and the upload command check the live Lens supports the copy's types and limits before any upload or prune. Extra Lens types or larger limits are compatible and never widen framework production. Insufficient support names the missing item and says deploy Lens first. A failed, denied or malformed discovery names URL, status and response, leaves support unknown and asks to repair access. No stale fallback. Lens validator stays final and a failed upload never prunes.
- Lens openapi prose enumeration (openapi.json:1717, docs/api.md) points to the generated set.
- Pending pre-handoff proofs: discovery access with the real consumer identity (production /v1/schema returned 403 on 2026-10-06); release-check source fetch with the release identity.

Foreclosed: framework-owned list (1b); per-list patching (1c); shared package (2b); live fetch for local work (2c); upload-and-let-Lens-reject (3b).

## Door proofs (2026-10-06)
- schema-discovery: passed.
  - Call: `bun run integration lens doctor` from the framework root.
  - Identity: `LENS_PROJECT_API_KEY_PROD` (project "Lens Upload Verification"), with no value read.
  - Result: the config, env, schema and session steps all passed. Schema reported "GET /v1/schema responded with apiVersion v1 (OpenAPI at /v1/openapi.json)". Session granted annotations.read, projects.read, annotations.resolve, mockups.read and mockups.write.
  - The earlier 403 came from an unauthenticated call, not from the consumer identity.
  - Limits: today's /v1/schema has no type map or limits, which the Lens leaf adds. The partner key is not covered (see video.md door proofs).
- release-fetch: passed.
  - Call: `gh api -H "Accept: application/vnd.github.raw" "repos/Tamdoma/tamdoma-lens/contents/packages/shared/src/mockupPath.ts?ref=84f6433a340a557e61ada0d64b2e24cbc06568f7"`, gh 2.102.0, logged in as ivanjuras.
  - Result: exit 0. `export const MOCKUP_CONTENT_TYPES: Record<string, string>` is at line 5, and the file is byte-identical to `git show 84f6433a3:packages/shared/src/mockupPath.ts`.
  - Cleanup: the scratch copy was deleted.
  - Limits: this proves the operator's gh identity only. A CI identity would need its own contents:read token for Tamdoma/tamdoma-lens.
