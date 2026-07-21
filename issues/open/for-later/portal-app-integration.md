# Seeded Framework Issue

## User Intent Snapshot

Operator request: framework projects need a two-way bridge to the operator's client-portal app so agents can push structured deliverables to clients (reports, changelog/timeline updates, information requests) and pull requested data back (structured client answers, uploaded file references, vault credentials the client submitted). The portal is a separate Tamdoma-App-Standard app — Cloudflare-hosted, versioned `/v1` API, OpenAPI 3.1, long-lived key → short-lived scoped agent-token exchange — implementing this repo's own `integrations/docs/app-api-contract.md` without any knowledge of the framework. The operator asked for this to be seeded as a framework issue proposing a new integration under `integrations/portal/`, with the hard boundary that the portal stays framework-unaware and framework skills stay portal-unaware: all mapping between the two lives in the integration folder.

## Observed Symptom

- No integration under `integrations/` can reach the client portal. Agents that produce client-facing deliverables have no runner surface to deliver them; delivery today is manual and out-of-band.
- There is no framework path to ask a client for structured data (typed field schemas) or to retrieve what the client answered, uploaded, or deposited into the portal's credential vault.
- Blueprints that could correlate their deliverables to the portal's purchasable catalog modules have no read surface for the catalog, so blueprint↔module correlation is untracked.

## Expected Behavior

`bun run integration portal <command>` gives every framework project a canonical, credential-guarded, contract-verified bridge to the portal's `/v1` agent API: structured pushes of hard-data deliverables, structured pulls of client responses and vault credentials, and a read-only catalog listing — with `doctor` proving reachability and session exchange end-to-end, exactly as `integrations/lens/` does for the Lens app.

## Why This Is Framework-Owned

- `integrations/docs/app-api-contract.md` exists precisely so app teams can build framework-consumable APIs with zero framework knowledge; the portal implements that contract. The reciprocal mapping obligation — translating the portal's `/v1` surface into runner commands — is assigned by the same contract to `integrations/<slug>/`, a framework surface.
- `integrations/docs/integration-contract.md` and `integrations/docs/add-integration.md` make adding an integration a one-folder change with framework-owned validation (`integrations/verify.ts`, registry cross-checks, secret-env index). No consumer project or portal-side change can provide this.
- Naming isolation is framework policy: the framework is slated to be renamed `kadmeon-factory`, and neither repo may hardcode the other's product name. The brand-neutral slug `portal` and the integration folder own all naming; skills call the runner surface (`bun run integration portal ...`) and never a product name.

## Broken Systemic Contract

Not a defect in an existing surface — a missing instance of an established contract pair. The app-api-contract's closing clause ("The integration folder (`integrations/<slug>/`) owns all mapping between the framework and the app API") is unfulfilled for the portal: the app side of the contract exists, the framework side does not. Until `integrations/portal/` exists, any skill that wants portal delivery would have to embed portal URLs, payload shapes, and credentials locally — exactly the coupling the integrations layer exists to prevent.

## Portal API Contract The Commands Consume

Per the app-api-contract, as implemented by the portal under base path `/v1`:

- `GET /v1/schema` — credential-tolerant discovery/health probe returning at least an API version (and the OpenAPI 3.1 document location).
- `POST` key→token exchange — exchanges the long-lived API key plus requested scopes for a short-lived scoped agent token; subsequent calls send it as a bearer token. The portal is expected to follow the generic defaults (`auth.exchange_path` `/session/exchange`, `auth.token_field` `agentToken`); if it diverges the way live Lens did, the declarative `exchange_path`/`token_field` config fields absorb it — never command code.
- Machine-readable error envelope `{ "error": { "code", "message" } }` with proper HTTP status codes.
- One-item writes: every write endpoint targets one explicit item; no bulk writes.
- Per-CLIENT API keys: a framework project maps 1:1 to a portal client, so a project's profile carries that client's key and all pushes route to that client automatically — commands never take a client-id flag.

## Recommended Direction

### Integration shape

`integrations/portal/` per the integration contract's capability blocks:

- `config.yaml` — `integration: portal`, `status: planned` initially (flipped to `active` when the live portal round-trips); `profiles` with one `credentials.api_key_env` per profile (the per-client key); `auth` with `base_path: /v1`, the app-api-contract exchange path, `required_scopes`, and per-profile `base_urls` (the contract places base URLs in the `auth` block); `commands` (list below); `settings` for any remaining non-secret operational `*_env` config so the secret-env index names every env var the integration reads. No secrets in config — env names only.
- `README.md` — commands, required env vars, discovery chain, scopes, artifacts, following the lens README shape.
- `commands/<name>.ts` per declared command, plus `index.ts` exporting the module contract (`commands`, `writeCommands`, `buildExchangePayload` since `auth` is declared).

### Commands

- `doctor` — mandatory; credential-tolerant config/env/`GET /v1/schema`/session-exchange steps, mirroring `integrations/lens/commands/doctor.ts`.
- `push-report` — send one block-based JSON report document. Write command (`--confirmed-by-user true`).
- `push-update` — send one typed changelog/timeline update. Write command.
- `push-resource` — send one durable resource for the client's permanent resource library: a `link` kind (https URL, title, workspace) or a `file` kind (uploaded document). The canonical example is handing the client a long-lived external link (e.g. a Lens feedback link). Write command.
- `create-info-request` — create one typed field-schema information request for the client. Write command.
- `pull-request-responses` — fetch structured client answers plus uploaded file references.
- `pull-client-credentials` — fetch vault credentials the client submitted; minimally scoped and audited on the portal side.
- `list-modules` — list portal catalog modules including `external_ref` values so agents can correlate blueprints to purchasable modules. Unmatched refs produce WARN findings in the command report (warn/halt reporting only) — never a hard failure, and never a coupling: catalog correlation is advisory metadata, not a gate.

### Structured-data rule

Reports and updates are hard data only: JSON validated against the portal's published block registry / typed schemas, rendered deterministically by the portal. Skills never emit prose-formatted output into the API; any narrative belongs inside typed block fields the registry defines. This keeps the integration a data pipe, not a formatting layer.

## Acceptance Criteria

- `bun run integration portal doctor` passes against a live portal (config, env, `GET /v1/schema`, session exchange all green).
- Each declared command round-trips against the portal's published OpenAPI 3.1 contract: request shapes validate, write commands refuse to dispatch without `--confirmed-by-user true`, error envelopes surface with their `code`.
- `bun run integrations:verify` (`integrations/verify.ts`) passes: declared commands have `commands/<command>.ts` files, credential env names are valid, docs present.
- Docs complete per `integrations/docs/add-integration.md`, including the secret-env index row for the new credential env name.
- `list-modules` reports unmatched `external_ref` values as WARN findings and still exits successfully.

## Constraints And Exclusions

- No changes to portal code from this repo; the portal team owns its side of the app-api-contract.
- No blueprint or skill coupling to portal names or endpoints — skills call the integration runner surface only; all portal knowledge stays inside `integrations/portal/`.
- No secrets in `config.yaml` or docs — env var names only, per the profiles/settings contract.
- Neither repo hardcodes the other's product name (framework rename to `kadmeon-factory` pending); the slug stays the brand-neutral `portal`.

## Framework Context Anchors

### Integration Docs

- `integrations/docs/integration-contract.md` — universal fields, `profiles`/`auth`/`commands`/`settings` blocks, write-guard and credential-tolerance semantics, `auth.base_urls` placement, live shapes table
- `integrations/docs/app-api-contract.md` — baseline endpoints, auth model, scopes, error contract, one-item write safety, framework-unawareness clause
- `integrations/docs/add-integration.md` — one-folder checklist, `doctor` obligations, verify/test/secret-env steps

### Reference Shapes

- `integrations/lens/config.yaml` — the profiles+auth+commands+settings HTTP-integration reference, including `exchange_path`/`token_field` divergence mapping
- `integrations/lens/README.md` — command/env/discovery/scopes/artifact documentation shape; documents the intentional Lens divergence from the generic exchange defaults
- `integrations/lens/commands/doctor.ts` — the credential-tolerant doctor step pattern (config → env → schema → session)

### Documentation

- `.claude/docs/reference-index.md` — Integration Docs section rows for `integrations/docs/*`, `integrations/_internal/profiles.ts`, `integrations/_internal/auth.ts`, and the lens surfaces

### Root Artifacts

- `issues/config.yaml` — grounding index and docs configuration consulted for this seed's anchor conventions

## Doc/Code Tensions

- The operator brief placed `base_urls` in the `settings` block; `integrations/docs/integration-contract.md` places per-profile base URLs inside the `auth` block and validates them bidirectionally against declared profiles. This seed follows the contract: `auth.base_urls` carries the URLs, `settings` carries only remaining non-secret `*_env` names.
- `integrations/docs/app-api-contract.md` illustrates the base path as `/agent`, while both live Lens and the proposed portal use `/v1`. Non-blocking: the contract treats the base path as app-chosen, and `auth.base_path` absorbs it — but the doc example no longer matches any live integration.
- Otherwise: none observed.
