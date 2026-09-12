# Design: portal-pull-and-catalog

## Binding decisions, verbatim

### Which portal key kinds does the bridge hold?
Operator 2026-09-12: "2a". Two credentials: a client key for push commands and vault reads, a partner key for `create-info-request` and `list-modules`. Each command declares its key kind; the exchange response `kind` is asserted and a wrong kind fails with a typed error. No client-id flag; `clientId` comes from the client-key session. Reason: delivers the seeded command list without portal changes. Foreclosed: client-key-only with dropped commands; widening the portal ceiling.

### How is the portal work grouped?
Operator 2026-09-12: "5a". One issue `portal-integration-bridge`, four leaves: `portal-skeleton-doctor`; `portal-push-commands` and `portal-pull-and-catalog` in parallel behind it; `portal-activation` behind all three. Foreclosed: two-leaf serial split.

Excluded: resource kinds (portal-push-commands); activation (portal-activation); skeleton config and helpers (portal-skeleton-doctor, consumed here).

### Standing creation-locked design lines

- Never mock auth.
- Server-side authorization on every non-public path.
- State changes as real backend mutations.
- No hardcoded secrets.
- No vanity tests.
- Mandatory negative and edge-case tests.
- Any chunk touching a user-visible flow must carry at least one verification command that exercises the flow end to end and leaves an artifact. Browser flows use Playwright only: headless Chromium, trace on, no video, installed as a consumer-repo dev dependency by the first chunk needing it. Non-browser flows use a real request or invocation. The gate judges the exit code and the completion half records the artifact path as evidence.
- Chunk ownership defaults to agent-owned. Only a step physically requiring the operator makes its chunk operator-owned, which parks at dispatch before any seat spawns. Credential access alone never qualifies.
- Every secret including production lives in the consumer repo's gitignored .env. The operator explicitly accepts that agents can read it. No secret vault, broker, or off-machine credential pile exists.

Current interpretation: the chunk terminology above refers to this leaf's owned work. User-visible flows retain an end-to-end command and artifact; verification uses the checker's verdict and blocking `checks` commands. Known human-only prerequisites are named and completed before opening a leaf, with completion recorded at the door. The historical dispatch sentence does not authorize opening a leaf with an unfinished human prerequisite or introduce a hold state. An unforeseen physical blocker ends the attempt and informs the operator. Credential access alone does not create a human-only prerequisite, and `hand_built` remains a separate explicit operator choice.

## Leaf architecture
Owned surfaces: `integrations/portal/commands/{pull-request-responses,pull-client-credentials,create-info-request,list-modules}.ts` (replacing stubs), fixtures in `integrations/tests/portal-pull.test.ts`, README command section.

Consumed from the skeleton: `portalRequestJson`, `exchangePartnerSession(ctx, scopes)` with scopes `info-requests.write` and `catalog.read`, `assertKeyKind`, `PortalApiError`. The skeleton declares `create-info-request` and `list-modules` credential-tolerant so the runner does not pre-exchange the client key for them; they exchange the partner key inside the command, following `integrations/lens/shared.ts:178-200`.

Portal shapes (openapi.json v0.2.0): `InfoRequestDetail` = `{request, responses[]}`, uploads referenced through `/v1/info-request-uploads/{uploadId}`; `VaultCredentialList` = `{credentials[]}`, `VaultRevealResult` = `{credential: {...,value}}`; `POST /v1/info-requests` takes a template id or an inline field schema (`RequestField` kinds text, long-text, select, file, secret); `GET /v1/modules` returns a principal-specific projection where `external_ref` is opaque.

Arguments: `pull-request-responses --request-id <id>`; `pull-client-credentials [--credential-id <id>]...` (reveals only the named ids, lists without values otherwise); `create-info-request --input <path>`; `list-modules [--expected-refs <path>]` where the file is a JSON string array. `pull-client-credentials` output carries revealed values only in the command result, never in a written artifact.

Verification: `bun run test:integrations`. Fixtures mock `fetch` at the request boundary only.

Exclusions: no vault writes; no bulk operations; no blueprint coupling to module names; no hard failure on unmatched refs.

Dependencies: `portal-skeleton-doctor`.
