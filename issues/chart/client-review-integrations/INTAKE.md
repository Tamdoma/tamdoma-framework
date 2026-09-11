# Intake: client-review-integrations

## Scope
Lens review closure requires verified change evidence, and framework projects have a two-way bridge to the client portal.

Territory only.

## Provenance
- Legacy path: issues/open/lens-closure-verification.md
- Legacy path: issues/open/portal-app-integration.md
- Operator: 2026-09-12, "take a look at the rest of the issues and consolidate them"

## Source: issues/open/lens-closure-verification.md
# Seeded Issue

## User Intent Snapshot

A client using the Lens review tool reported that comments they left were marked "resolved" but the described website changes had never actually been made. Investigation traced this to the Lens closure/resolve workflow accepting an agent's self-asserted claim of an applied edit as proof of closure, with no check that the edit is present in the site source. The operator wants the closure path to require substantiated proof — that the claimed edit actually landed — before an annotation can be resolved, so a silently-skipped edit can never ship to a client as "resolved."

## Observed Symptom

Multiple annotations were transitioned to `status: resolved` in Lens, each carrying a manifest entry with `disposition: applied_content` and a prose `applied_text` describing the change, while the corresponding change was absent from the rendered site. The failures clustered where a "site-wide" edit was applied to the primary page-data set but silently missed a whole class of live pages that were never in the edit's scope, and also appeared as edits attributed to the wrong target page and a route consolidation performed without its accompanying redirect. The common thread: the resolve succeeded on the strength of the manifest's own description, and nothing surfaced the divergence until the client manually spot-checked the live pages.

## Expected Behavior

A resolve should be authorized only when the annotation's claimed edit is verified to exist in the actual project source. Concretely, closure authorization should be able to fail — and block the resolve — when the manifest asserts an applied change that is not physically present (old content still there / new content absent / the declared touched files unchanged). Self-described application without a substance check should not be sufficient to move an annotation to resolved.

## Violated Intent

"Resolved" is a claim to the client that their requested change is done. The closure contract is supposed to be the guardrail that makes that claim trustworthy. Today the guardrail verifies only that the paperwork is well-formed — that a resolved annotation has a matching manifest entry with an applied disposition and a non-empty description — and never verifies that the described change is real. The promise implied by "resolved" (the edit exists in the deliverable) is therefore unbacked by any enforcement.

## Why This Is Systemic

The gap is in the shared closure-authorization contract of the Lens integration, not in any one project's content. It is exercised on every resolve, for every annotation, on every project, regardless of operator. Any edit pass that misses a file, targets the wrong surface, or omits a companion change will still authorize resolve and report success, because the authorization logic has no channel through which the source state can contradict the manifest's self-report. The observed project is one instance of a defect that reproduces structurally wherever the workflow is used.

## Broken Systemic Contract

The closure-authorization step treats the applied-annotations manifest as self-proving. Authorization checks that the annotation id appears in the latest round with an "applied" disposition and that the disposition's required descriptive field is a non-empty string, then authorizes the resolve. The companion audit that cross-references Lens-resolved annotations against the manifest only confirms a matching applied entry exists; it likewise never inspects the deliverable source. The integrity field that looks like a content fingerprint is never recomputed or compared against the annotation target or the edit, so it carries no verification weight. The result is a closure contract whose "proof" is a restatement of the claim being proven — shape is enforced, substance is not.

## Scope Of The Problem

In scope: the closure-authorization and closure-audit contract of the Lens integration — the logic that decides whether an annotation may be marked resolved, and the audit that reports closure integrity. The systemic fix is the introduction of a deterministic substance check into that authorization path (and/or a mandatory pre-resolve verification gate), plus a defined, verifiable meaning for the manifest's integrity field. For a built-site review round the deliverable the client evaluates is the served review surface, not only the source files, so the substance check must confirm the specific annotation's edit is present on the served page for that annotation — the existing per-round served check is real but coarse (it verifies only the root page's title/description/first-H1 meta-slice at round open, not each annotation's edit on its own page).

Out of scope: the one-off content corrections on the project that exposed the defect (a stale price left on a location page, a missing route redirect, mis-targeted copy). Those are local remediation, already handled separately, and must not be dragged into the systemic issue.

## Recommended Direction

Add a deterministic edit-landed verification to the closure path, gating the resolve, without attempting any subjective quality judgement:

- Before authorizing a resolve for an applied disposition, verify the claim against the deliverable source — e.g. re-resolve the annotation's anchored target and assert the pre-edit content is absent and/or the declared post-edit content is present, or, as a weaker floor, assert that the declared touched files actually changed relative to the round's base snapshot and that a content-anchored assertion for the entry passes.
- Give the manifest integrity field a single defined, recomputable meaning (a real content hash over a defined input) and check it during authorization, so it stops being decorative and starts backing the claim.
- Make the closure-audit command report substance divergence (resolved-with-applied-entry-but-edit-not-present) as a distinct, actionable category, not only the presence/absence of a matching manifest entry.
- Keep the check purely factual: it confirms the described change physically landed; it does not evaluate whether the change is good, sufficient, or well-written.

## Acceptance Criteria

- A resolve for an applied disposition fails (and does not transition the annotation) when the claimed edit is not present in the deliverable source.
- A resolve for an applied disposition succeeds when the claimed edit is present.
- The closure-audit command can distinguish "resolved and substantiated in source" from "resolved but the edit is not present in source."
- The manifest integrity field has a defined, recomputable meaning and is checked during authorization.
- The substance check makes no subjective quality assessment; it only confirms the edit landed.
- Existing shape checks (id present in latest round, applied disposition, required descriptive field) remain enforced.

## Constraints And Exclusions

- Verification-only: no subjective or quality judgement of the edit's content.
- Systemic only: excludes the specific project's content remediation (price left on a location page, missing redirect, mis-targeted copy), which is local cleanup already handled.
- Distinct from the three previously seeded `dev-lens-connector` contract defects (doctor field comparison, self-log write gate, shipped-fixture validation) recorded at `issues/open/unsatisfiable-skill-contracts.md`; this issue is the closure substance-verification gap, not those.
- Must preserve the existing well-formedness guarantees of the applied-annotations manifest and the resolve/audit command surface.

## Sanitized Evidence Summary

During Lens closure, annotations were transitioned to resolved on the strength of a self-described "applied" manifest entry while the described change was absent from the rendered deliverable. The authorization step verified only that the manifest entry was well-formed and carried an applied disposition; the closure audit verified only that a matching applied entry existed; neither inspected the deliverable source, and the manifest's integrity field was never recomputed or compared. A "site-wide" edit that silently skipped an entire class of live pages therefore authorized resolve and reported success, and the divergence surfaced only through manual client spot-checking.

## Grounding Anchors

- integrations/lens/closure-proof.ts
- integrations/lens/commands/resolve.ts
- integrations/lens/commands/verify-closures.ts
- issues/config.yaml

## Doc/Code Tensions

None observed. The defect is an absent verification in the live closure path, not a documented contract the code fails to honor; the configured grounding docs do not claim a substance check exists.

## Source: issues/open/portal-app-integration.md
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

## Agent findings
- None yet. Territory reserved 2026-09-12, not drained.
