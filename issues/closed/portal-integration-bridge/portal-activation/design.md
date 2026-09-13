# Design: portal-activation

## Binding decisions, verbatim

### When does the integration flip to active, and who supplies the live inputs?
Operator 2026-09-12: "4a". Land `status: planned` with fixture tests; a final leaf flips to `active` after `doctor` passes against the deployed portal. Deployed base URL is known: `https://portal-api.tamdoma.ai` answers `GET /v1/schema` with apiVersion v1 (probed 2026-09-12). The two issued API keys in the framework `.env` are the operator-supplied human prerequisite, completed before the activation leaf opens. Foreclosed: requiring active in the first leaf.

### Which portal key kinds does the bridge hold?
Operator 2026-09-12: "2a". Two credentials: a client key for push commands and vault reads, a partner key for `create-info-request` and `list-modules`. Each command declares its key kind; the exchange response `kind` is asserted and a wrong kind fails with a typed error. No client-id flag; `clientId` comes from the client-key session. Reason: delivers the seeded command list without portal changes. Foreclosed: client-key-only with dropped commands; widening the portal ceiling.

### How is the portal work grouped?
Operator 2026-09-12: "5a". One issue `portal-integration-bridge`, four leaves: `portal-skeleton-doctor`; `portal-push-commands` and `portal-pull-and-catalog` in parallel behind it; `portal-activation` behind all three. Foreclosed: two-leaf serial split.

Excluded: resource kinds and all command bodies (owned by the two command leaves).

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
Owned surfaces: `integrations/portal/config.yaml` status field; README status note; the two evidence artifacts under the runner's artifact directory.

The leaf is agent-owned. Reading the keys from `.env` is credential access, which never makes a chunk operator-owned. The keys being issued and placed is the operator prerequisite, recorded complete at the door before dispatch. If doctor fails because a key is absent or the portal rejects it, the attempt ends and names the failing step; no fixture substitute is accepted as evidence.

Verification: `bun run integration portal doctor`, `bun run integration portal list-modules`, `bun run integrations:verify`, `bun run validators:verify-secret-env-index`, `bun run test:integrations`.

Exclusions: no command changes; no portal-side changes.

Dependencies: `portal-skeleton-doctor`, `portal-push-commands`, `portal-pull-and-catalog`.
