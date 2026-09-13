# Design: portal-push-commands

## Binding decisions, verbatim

### Which portal key kinds does the bridge hold?
Operator 2026-09-12: "2a". Two credentials: a client key for push commands and vault reads, a partner key for `create-info-request` and `list-modules`. Each command declares its key kind; the exchange response `kind` is asserted and a wrong kind fails with a typed error. No client-id flag; `clientId` comes from the client-key session. Reason: delivers the seeded command list without portal changes. Foreclosed: client-key-only with dropped commands; widening the portal ceiling.

### Does push-resource ship link only?
Operator 2026-09-12: "3a". `push-resource` sends link resources only. Reason: `POST /v1/resources` accepts only `LinkResourceInput`. Foreclosed: a file kind against a non-existent endpoint; file resources are new intake when the portal exposes them.

### How is the portal work grouped?
Operator 2026-09-12: "5a". One issue `portal-integration-bridge`, four leaves: `portal-skeleton-doctor`; `portal-push-commands` and `portal-pull-and-catalog` in parallel behind it; `portal-activation` behind all three. Foreclosed: two-leaf serial split.

Excluded: activation (owned by portal-activation); the skeleton config and helpers (owned by portal-skeleton-doctor and consumed here).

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
Owned surfaces: `integrations/portal/commands/{push-report,push-update,push-resource}.ts` (replacing the skeleton stubs), their fixtures in `integrations/tests/portal.test.ts` or a sibling `portal-push.test.ts`, and the command section of `integrations/portal/README.md`.

Interfaces consumed from the skeleton: `portalRequestJson`, `assertKeyKind(exchange, 'client')`, `PortalApiError`. The runner supplies the client-key session for non-credential-tolerant commands.

Portal shapes (openapi.json v0.2.0): `ReportEnvelope` requires `$schema: "report-v1"`, `title`, `workspace` (`^[a-z0-9]+(-[a-z0-9]+)*$`), `blocks` (typed block registry: heading, paragraph, bullet-list, table, metric-grid, chart, changelog-entry), `additionalProperties: false`. `UpdateInput` requires `workspace`, `kind` in progress|milestone|change|issue|notice, `title`, `occurred_at`. `LinkResourceInput` requires `kind: "link"`, `workspace`, `title`, `url` (https). The commands do not re-validate block contents locally; the portal's 400 envelope is the validator and its `code` is surfaced. The only local checks are file readability, JSON parse, and the `kind: link` guard.

Argument: `--input <path>` to a JSON file. Artifact: the runner's JSON output.

Verification: `bun run test:integrations`. Fixtures mock `fetch` at the request boundary only; the exchange and the runner path are real.

Exclusions: no file resources; no bulk sends; no local schema duplication; no partner-key use.

Dependencies: `portal-skeleton-doctor`.
