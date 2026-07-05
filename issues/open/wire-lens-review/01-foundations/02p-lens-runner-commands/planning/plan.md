# Planning Brief

Parent seed: `issues/open/wire-lens-review.md`
Series: `issues/open/wire-lens-review/`
Phase: `01-foundations`
Issue root: `issues/open/wire-lens-review/01-foundations/02p-lens-runner-commands/`

## User Intent Snapshot

Extend the integrations/lens runner with the provisioning commands the review flow needs — project ensure, domain ensure, review-link ensure, and partner mockup_host ensure. (The folder-upload command was split out to leaf 06 `04-upload-integration/06s-lens-upload-command/` by operator-directed restructure on 2026-07-05.)

- Requested change: new `bun run integration lens <command>` surfaces covering the provisioning path against `/v1`.
- Outcome sought: the `dev-lens-connector` skill (leaf 04) can drive every Lens-side provisioning step through runner commands instead of raw API calls.
- Why this matters now: the review phase must provision projects, domains, and review links automatically ("fully automatic if the project isn't already created in the UI" — operator-locked); today the runner only wraps doctor/project/pull/resolve/mint-key/rotate-key.
- Constraints and exclusions: the `lens-mint-key` dependency is satisfied (its seam is merged and live); no R2 credentials in the framework `.env`; upload is out of scope here (leaf 06).
- Decision trigger: operator-locked in the series grill (rounds 1, 2, 5); all remaining forks resolved by the planning synthesis below.

## Observed Symptom

The runner wraps doctor, project, pull, resolve, mint-key, and rotate-key; no command can create a project, set client_slug or domains, mint review links, set partner mockup_host, or upload mockup files.

The live `/v1` surface (verified against both the sibling checkout `tamdoma-lens/workers/api/src/v1Routes.ts` and the production `GET /v1/openapi.json`) already exposes everything this leaf needs — `GET|POST /v1/projects`, `PATCH /v1/projects/:projectId`, `GET|POST /v1/projects/:projectId/domains`, `GET|POST /v1/projects/:projectId/review-links` (+revoke/delete), `GET|PATCH /v1/partner`. (Mockup upload has no route yet; that gap is owned by leaf 06.)

## Expected Behavior

Four new runner commands cover the provisioning path against `/v1` with write guards on every write, reusing the merged partner-key seam.

Final command set (names settled — see Decision):

1. `ensure-project`: list the partner's projects (`GET /v1/projects`), match by name/`client_slug`, create via `POST /v1/projects` when absent; never duplicates. Lens derives `client_slug` server-side at create. Creation mints and reveals a one-time project API key — the command prints it once through the existing reveal→paste convention and returns only masked key metadata plus the project id and `client_slug` machine-readably.
2. `ensure-domain`: ensure the partner `mockup_host` is registered as a project domain (`POST /v1/projects/:projectId/domains` with `host` + `mode`); `409 DOMAIN_EXISTS` is idempotent success.
3. `ensure-mockup-host`: read the partner record (`GET /v1/partner`); when `mockup_host` is absent, set it via guarded `PATCH /v1/partner` from an explicit operator-supplied flag.
4. `ensure-review-link`: list review links (`GET /v1/projects/:projectId/review-links` — active links include the reconstructed shareable URL), reuse an active link whose `startUrl` matches the gallery index inside `/<client_slug>/`, create only when none exists. Lens enforces `START_URL_NOT_ALLOWED` for URLs outside the project's domains or mockup-host slug folder.

Every write command carries the existing write-guard discipline (`--confirmed-by-user true` parity with `resolve`); all four ensure commands are credential-tolerant partner-key commands.

## Scope Of The Leaf

integrations/lens/** (runner commands, config, README) plus their .temp artifact contracts.

Named surfaces:

- `integrations/lens/config.yaml` (`commands:` list additions).
- `integrations/lens/index.ts` (command map, `writeCommands`, `credentialTolerantCommands`).
- `integrations/lens/commands/` (four new command modules following the `mint-key.ts` partner-key pattern).
- `integrations/lens/README.md` command, scope, and credential-set documentation.
- Artifact outputs under `.temp/integrations/lens/` (unscoped; command-owned project subdirectories only once an id is known).
- `integrations/tests/lens.test.ts` (existing Lens test surface, confirmed present, to be extended).

## Non-Goals

- No skill-level orchestration (leaf 04 owns subroutines, prompting, and HALT flows).
- No R2 credential handling of any kind.
- No changes to the six existing commands beyond documentation adjacency.
- No project-key minting logic — `mint-key` owns the standalone lane; `ensure-project` only surfaces the reveal that `POST /v1/projects` returns on the create path.
- No generic runner changes: no subcommand grammar, no declarative per-command scope model, no new classification lists.
- No upload command — split out to leaf 06 (`04-upload-integration/06s-lens-upload-command/`), which also owns the cross-repo stale-file-prevention requirement.
- No Lens-side implementation.
- No retry/queue infrastructure beyond the integration layer's existing error envelope handling.

## Deliverables

- Four command modules under `integrations/lens/commands/` registered in `config.yaml` and `index.ts`.
- Write-guard coverage for every command; credential-tolerant partner-key classification for all four ensures.
- Machine-readable artifacts for each command's result under `.temp/integrations/lens/`.
- Updated `integrations/lens/README.md` (commands, per-command requested scopes, credential sets).
- Extended `integrations/tests/lens.test.ts` coverage.

## Inputs Reviewed

- Parent seed `issues/open/wire-lens-review.md` with operator-locked decisions.
- Both planning consultant files (`planning/claude.md`, `planning/codex.md`) including independent positions, rebuttals, and the operator-requested rebuttal-of-rebuttal round.
- Live framework surfaces: `integrations/_runner.ts`, `integrations/lens/index.ts`, `integrations/lens/config.yaml`, `integrations/lens/shared.ts`, `integrations/lens/commands/mint-key.ts`, `integrations/lens/README.md`, `integrations/tests/lens.test.ts`.
- Sibling repo `C:/Code/tamdoma-lens` at current `main` (pulled during synthesis): `workers/api/src/v1Routes.ts`, `workers/api/src/scopes.ts`, `workers/api/src/handlers/{projects,domains,reviewLinks,partnerSelf}.ts`, `packages/shared/src/slug.ts`, `docs/data-model.md`.
- Production contract: `GET /v1/schema` → `GET /v1/openapi.json` fetched live from the deployed API during synthesis.

## Findings

Verified against the sibling checkout and the live production openapi during the synthesis pass:

- `POST /v1/projects` requires `projects.write`; body is `{ name, partner_id? }` — it does **not** accept a `client_slug`. Lens derives the slug server-side at create via `deriveClientSlug(name, takenClientSlugs)` with per-partner collision suffixing (`tamdoma-lens/workers/api/src/handlers/projects.ts`, `tamdoma-lens/packages/shared/src/slug.ts`). `PATCH /v1/projects/:id` can later re-derive/set it.
- `POST /v1/projects` (201) returns the created project **plus a one-time project API key reveal** (`oneTimeApiKey`, masked metadata). The create path of `ensure-project` therefore handles a genuine plaintext credential and must reuse the `printLensKeyReveal` convention: print once to terminal, never persist, return only masked metadata.
- Duplicate domains fail with `409 DOMAIN_EXISTS` (`tamdoma-lens/workers/api/src/handlers/domains.ts:44,59`) — clean idempotency signal for `ensure-domain`.
- Review links: `startUrl` must be inside a project domain, or inside `/<client_slug>/` on the partner mockup host (`START_URL_NOT_ALLOWED` otherwise); active links in the list response include the reconstructed shareable URL, so reuse-then-create is implementable without storing tokens (`tamdoma-lens/workers/api/src/handlers/reviewLinks.ts`).
- Scope ceilings (`tamdoma-lens/workers/api/src/scopes.ts`): the partner-key ceiling covers every scope except `partners.manage` — including `projects.write`, `domains.write`, `review-links.write`, `partner.write`. The project-key ceiling excludes `projects.write`, `domains.write`, and `partner.write`. Provisioning writes therefore require the partner key; only `ensure-review-link` could theoretically ride a project key, and uniformity plus the bootstrap case rules that out.
- Per-command requested scopes (command-local exchange): `ensure-project` → `projects.read`, `projects.write`; `ensure-domain` → `domains.read`, `domains.write`; `ensure-mockup-host` → `partner.read`, `partner.write`; `ensure-review-link` → `review-links.read`, `review-links.write`.
- `GET /v1/projects` lists the caller's tenancy (partner principals see their own projects) with an optional `partner_id` filter — the lookup surface `ensure-project` needs exists; no degraded fallback required.
- No mockup upload route exists in `v1Routes.ts` or the production openapi; no `add-mockup-upload` issue exists in the Lens repo. The route contract is unwritten, so its semantics are still open to be specified.
- The runner dispatches single flat command tokens (`parseCliArgs` destructures `[integration, command]`); classification lists `writeCommands`, `artifactScopedCommands`, `credentialTolerantCommands` come from the module export; `artifactScopedCommands` resolves the artifact directory from `LENS_PROJECT_ID_PROD` (`integrations/_runner.ts`, `integrations/lens/shared.ts`).
- A Lens command test surface exists at `integrations/tests/lens.test.ts` and is the extension point for new command tests.

## Judge Synthesis

Both consultants converged through the debate rounds on the load-bearing structure: five narrow flat commands on the merged partner-key seam, no composite command, no generic runner changes, no declarative per-command scope model, Lens-owned `client_slug`, review-link reuse-then-create, and unscoped artifacts for provisioning commands. The synthesis pass then verified the sibling repo and live openapi directly, which confirmed every converged position and resolved the one remaining fork (upload) with evidence neither consultant had:

- Naming (fork 2): Claude's verb-first correction was adopted by Codex in both addendum rounds; `mint-key`/`rotate-key` set the verb-first precedent. Settled: `ensure-project`, `ensure-domain`, `ensure-mockup-host`, `ensure-review-link`, `upload`.
- Credential sourcing: Claude's uniform partner-key position, accepted by Codex in its final addendum, is now also confirmed by the scope ceilings — project keys cannot perform the provisioning writes at all. Settled: all four ensures are partner-key, command-local, credential-tolerant, with no runner-managed exchange path.
- `client_slug` (fork 3): both consultants chose Lens-owned derivation; the code confirms Lens derives at create and the create body cannot even carry a slug. Settled: send `name`, record the returned `client_slug` as authority.
- Artifacts: both agree provisioning commands stay out of `artifactScopedCommands` (bootstrap-ordering collision with `LENS_PROJECT_ID_PROD`). Settled.
- Upload (fork 4): Codex demanded no stale-residue as an acceptance bar; Claude refused to block the leaf on an unreadable sibling design. Verification dissolved the premise of the standoff: the sibling is now readable, the route does not exist, and its contract is unwritten — so the stale-file requirement can simply be authored into the Lens-side issue rather than waited on. Merged: Codex's acceptance bar becomes an upfront cross-repo requirement; Claude's operator-ruling escape hatch covers the case where the route somehow lands without it.
- New synthesis finding neither consultant had: `POST /v1/projects` reveals a one-time project API key. The reveal→paste convention both consultants debated for the project id is mandatory for the create path anyway — for the key. The project id and `client_slug` are plain operational values and go machine-readably into the result and artifact (Codex's calibration), while the key prints once and never persists (Claude's convention, now load-bearing).

## Decision

Ship four narrow, flat, verb-first commands on the existing partner-key seam; no new architecture. (The fifth command, `upload`, was settled by this synthesis and then moved to leaf 06 by operator-directed restructure.)

1. **Commands**: `ensure-project`, `ensure-domain`, `ensure-mockup-host`, `ensure-review-link` — one module each under `integrations/lens/commands/`, registered in `config.yaml` and `index.ts`. No composite command; leaf 04 owns orchestration.
2. **Classification**: all four in `writeCommands` (static guard, `--confirmed-by-user true`) and in `credentialTolerantCommands` with command-local `exchangeLensPartnerSession(ctx, scopes)` requesting only that command's scopes (per Findings). None join `artifactScopedCommands`.
3. **`ensure-project` shape**: `GET /v1/projects` lookup by name/`client_slug` → no-op report when found; `POST /v1/projects` when absent. On create, print the `oneTimeApiKey` via the existing reveal convention (never persisted, masked metadata only in JSON) and instruct the operator to paste it as `LENS_PROJECT_API_KEY_PROD` and the project id as `LENS_PROJECT_ID_PROD`; the command never reads or writes `.env`. Result and artifact carry project id + returned `client_slug` machine-readably.
4. **`upload`**: settled here (blocked on the Lens route; stale-file-prevention as the cross-repo requirement; operator-ruling escape hatch for additive-only) and carried whole into leaf 06 `04-upload-integration/06s-lens-upload-command/`, which now owns it.
5. **Artifacts**: each command writes `<command>.latest.json` under the unscoped `.temp/integrations/lens/` base dir, moving under a `<project-id>/` subdirectory it creates itself once the id is known from the response. No collisions with `annotations.latest.{json,md}`.
6. **Docs and tests**: README command table, per-command requested scopes, and credential sets updated in the same change; `integrations/tests/lens.test.ts` extended. No new env vars expected, so no secret-env index movement.

## Detailed Checklist

- [ ] Pre-work gates
  - [ ] Re-confirm the production openapi at implementation time (`GET /v1/schema` → `GET /v1/openapi.json`) and pin request/response shapes for project list/create/patch, domains, partner read/patch, and review-links into the implementation plan.
- [ ] Provisioning commands (each: partner-key command-local exchange, minimal scopes, write-guarded, credential-tolerant, unscoped artifact)
  - [ ] `ensure-project`: lookup via `GET /v1/projects` (name/`client_slug` match) → create via `POST /v1/projects` `{ name }`; one-time key reveal through the `printLensKeyReveal` convention on create; artifact records project id + Lens-returned `client_slug`; no-op path reports identical ids; never calls `getLensProjectId` as a precondition.
  - [ ] `ensure-domain`: `POST /v1/projects/:id/domains` `{ host, mode }`; treat `409 DOMAIN_EXISTS` as idempotent success; artifact records domain id/host/mode.
  - [ ] `ensure-mockup-host`: `GET /v1/partner` → guarded `PATCH /v1/partner` `{ mockup_host }` only when absent; host supplied via explicit flag; artifact records the partner's `mockup_host`.
  - [ ] `ensure-review-link`: `GET /v1/projects/:id/review-links` → reuse active link whose `startUrl` matches the gallery index inside `/<client_slug>/`, else `POST` create; artifact records shareable URL + `startUrl`; surface `START_URL_NOT_ALLOWED` with full request context.
- [ ] Registration and cross-cutting
  - [ ] Register all four in `integrations/lens/index.ts` (command map + `writeCommands` + `credentialTolerantCommands`) and `integrations/lens/config.yaml` `commands:`.
  - [ ] Reuse `exchangeLensPartnerSession`, `lensRequestJson`, boundary parsers, and snake_case→camelCase response translation; no second HTTP helper stack.
  - [ ] Write guards on every command with `--confirmed-by-user true` parity; error envelopes carry request params, response body, and status.
  - [ ] README updated: command table, per-command requested scopes, credential sets.
  - [ ] No plaintext credentials in artifacts, logs, JSON results, or error text; one-time reveals print to terminal only.
- [ ] Verification and regression
  - [ ] Extend `integrations/tests/lens.test.ts`: registration, write-guard refusal, credential-tolerant partner exchange, idempotent ensure behavior (no-op paths), plaintext-free results/errors, artifact shapes.
  - [ ] Credential-missing behavior stays graceful per doctor conventions; existing six commands byte-stable.
  - [ ] Live smoke against production Lens: read/lookup paths freely; each guarded write exercised once with operator confirmation.
  - [ ] Secret-env verifier (`bun run validators:verify-secret-env-index`) only if any env declaration lane moves (none expected).

## Acceptance Criteria

Each command runs against production Lens with credential-tolerant behavior, write-guard parity with resolve, and machine-readable artifacts under .temp/integrations/lens/.

Individually checkable:

1. `ensure-project` on a missing project creates it, reveals the one-time project key exactly once to the terminal, and records the Lens-derived `client_slug`; on an existing project it is a no-op that reports the same ids with no key material.
2. `ensure-domain` succeeds idempotently across repeated runs (`409 DOMAIN_EXISTS` → success).
3. `ensure-mockup-host` sets the partner `mockup_host` only when absent and never overwrites an existing value without explicit intent.
4. `ensure-review-link` reuses an active matching link across repeated runs and yields a URL whose `startUrl` Lens accepts (inside `/<client_slug>/` on the mockup host).
5. Every write refused without `--confirmed-by-user true`.
6. README documents all new commands and their requested scopes; `integrations/tests/lens.test.ts` extensions pass; secret-env verifier passes if touched.

## Constraints And Exclusions

No R2 credentials in the framework .env; upload out of scope (leaf 06).

Inherited bindings: prod-only single profile; boundary translation owns field-shape mapping; plaintext credentials never land in artifacts or logs (one-time terminal reveals are the sanctioned exception); the `lens-mint-key` seam is consumed, not re-litigated.

## Done Means

The Lens runner can take a partner from "project doesn't exist" to "client-ready review link" entirely through guarded `bun run integration lens` commands — project, domain, mockup host, and review link all provisioned idempotently. (Publishing files behind that link is leaf 06's Done Means.)

## Grounding Anchors

- `integrations/_runner.ts`
- `integrations/lens/index.ts`
- `integrations/lens/config.yaml`
- `integrations/lens/shared.ts`
- `integrations/lens/commands/mint-key.ts`
- `integrations/lens/README.md`
- `integrations/tests/lens.test.ts`
- Sibling repo (current `main`, verified this pass): `tamdoma-lens/workers/api/src/v1Routes.ts`, `tamdoma-lens/workers/api/src/scopes.ts`, `tamdoma-lens/workers/api/src/handlers/projects.ts`, `tamdoma-lens/workers/api/src/handlers/domains.ts`, `tamdoma-lens/workers/api/src/handlers/reviewLinks.ts`, `tamdoma-lens/packages/shared/src/slug.ts`, `tamdoma-lens/docs/data-model.md`
- Live production contract: `GET /v1/schema` → `GET /v1/openapi.json` (fetched during synthesis)

## Doc/Code Tensions

- Resolved: the brief's noun-first command examples (`project ensure`) were planning shorthand; the runner consumes one flat command token, and the shipped verb-first `mint-key`/`rotate-key` precedent settles the names as `ensure-*`.
- Resolved: the brief's "scope declarations per command" maps onto command-local requested scopes at partner exchange, not a declarative config model — the integration contract supports only integration-wide `auth.required_scopes` plus command-local exchange.
- Resolved: the brief's artifact convention `.temp/integrations/lens/<project-id>/` collides with bootstrap ordering for provisioning commands; they stay out of `artifactScopedCommands` and create their own project subdirectory once an id is known.
- Resolved: the brief's `lens-mint-key` D-merge pre-work gate is met; the seam is in the live tree.
- Diverged and corrected: the brief assumed `POST /v1/projects` accepts or requires a `client_slug`; the live contract derives it server-side from `name` and the create body carries only `{ name, partner_id? }`.
- New: `POST /v1/projects` reveals a one-time project API key on create — undocumented in the brief and both original consultant positions; `ensure-project` must handle it under the reveal convention.
- Diverged: the brief cites `tamdoma-lens/issues/open/add-mockup-upload.md` as the companion seed; no such issue exists in the Lens repo yet, and no upload route exists in `v1Routes.ts` or the production openapi. The stale-file-prevention requirement travels into that issue when it is authored.
- Process note: an initial stale `tamdoma-lens` checkout (old `lens-main`, pre-`/v1` admin-header model) was pulled mid-synthesis and would have contradicted every `/v1` claim; the operator re-pulled current `main`, which matches the live production openapi. Sibling grounding must always confirm the checkout tracks `origin/main` before trusting it.

## Addendum Log

- 2026-07-02: Materialized from parent seed `issues/open/wire-lens-review.md`; the pre-seed planning grill (6 AskUserQuestion rounds) resolved all material fuzz and its answers are integrated above as operator-locked decisions.
- 2026-07-05: Planning synthesis written from both consultant positions, both rebuttal addendums, and the operator-requested rebuttal-of-rebuttal round; sibling `tamdoma-lens` repo (current `main`) and the live production openapi verified during the pass; all five forks resolved, no user choice outstanding.
- 2026-07-05: Operator-directed restructure — the `upload` command (its gate, cross-repo stale-file-prevention requirement, and acceptance criterion) moved whole to new trailing leaf 06 `04-upload-integration/06s-lens-upload-command/` so this leaf and the rest of the series can proceed while the Lens-side upload route issue is finished on the operator's home machine. This leaf now ships four commands.
