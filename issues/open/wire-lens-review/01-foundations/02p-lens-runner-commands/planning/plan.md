# Planning Brief

Parent seed: `issues/open/wire-lens-review.md`
Series: `issues/open/wire-lens-review/`
Phase: `01-foundations`
Issue root: `issues/open/wire-lens-review/01-foundations/02p-lens-runner-commands/`

## User Intent Snapshot

Extend the integrations/lens runner with the provisioning and publishing commands the review flow needs — project ensure, domain ensure, review-link create, partner mockup_host ensure, and folder upload.

- Requested change: new `bun run integration lens <command>` surfaces covering the full publish path against `/v1`.
- Outcome sought: the `dev-lens-connector` skill (leaf 04) can drive every Lens-side step through runner commands instead of raw API calls.
- Why this matters now: the review phase must provision projects, domains, review links, and uploads automatically ("fully automatic if the project isn't already created in the UI" — operator-locked); today the runner only wraps doctor/project/pull/resolve.
- Constraints and exclusions: hard dependency on `lens-mint-key` merging first (it owns the partner-key command seam); upload is blocked on the tamdoma-lens `add-mockup-upload` route; no R2 credentials in the framework `.env`.
- Decision trigger: operator-locked in the series grill (rounds 1, 2, 5); remaining forks below.

## Observed Symptom

The runner only wraps doctor, project, pull, and resolve; no command can create a project, set client_slug or domains, mint review links, set partner mockup_host, or upload mockup files.

Concretely, `integrations/lens/README.md` documents exactly four commands (`doctor`, `project`, `pull`, `resolve`) whose scopes are `projects.read`, `annotations.read`, `annotations.resolve`. The live `/v1` surface (`tamdoma-lens/workers/api/src/v1Routes.ts`) already exposes everything the flow needs — `POST /v1/projects`, `PATCH /v1/projects/:projectId`, `GET|POST /v1/projects/:projectId/domains`, `GET|POST /v1/projects/:projectId/review-links` (+revoke/delete), `PATCH /v1/partner` — except a mockup upload route, which does not exist and is being added by the companion Lens-side issue.

## Expected Behavior

New runner commands cover the full publish path against /v1 with write guards on every write, reusing the partner-key seam lens-mint-key establishes; upload consumes the new /v1 upload route.

Fully expanded, the command set this leaf plans (final names are a consult decision):

1. `project ensure`: find the partner's project for this buildout (by `client_slug` or name) or create it (`POST /v1/projects`) with the derived `client_slug`; report ids; never duplicate an existing project.
2. `domains ensure`: ensure the partner `mockup_host` is registered as a project domain (`POST /v1/projects/:projectId/domains`, mode per the Lens domain model); `409 DOMAIN_EXISTS` is idempotent success.
3. `review-link create`: mint a review link whose `start_url` points at the gallery index inside `/<client_slug>/` (Lens enforces the folder constraint for partner mockup hosts).
4. `partner ensure-mockup-host`: read the partner record; when `mockup_host` is absent, set it via `PATCH /v1/partner` from operator input.
5. `upload`: push a local folder of variant/gallery HTML to the project's `/<client_slug>/` mockup folder through the new `/v1` upload route (blocked until the companion issue deploys).
6. Every write command carries the existing write-guard discipline (`--confirmed-by-user true` parity with `resolve`); reads are credential-tolerant where doctor conventions apply.

## Scope Of The Leaf

integrations/lens/** (runner commands, config, README) plus their .temp artifact contracts.

Named surfaces:

- `integrations/lens/config.yaml` (command declarations, auth scopes per command).
- The Lens integration command implementations (wherever the runner's per-integration command code resides — the `lens-mint-key` implementation will have established the pattern for partner-key commands by the time this leaf executes).
- `integrations/lens/README.md` command and scope documentation.
- Artifact outputs under `.temp/integrations/lens/<project-id>/` following the existing `annotations.latest.{json,md}` conventions.

## Non-Goals

- No skill-level orchestration (leaf 04 owns subroutines, prompting, and HALT flows).
- No R2 credential handling of any kind.
- No changes to the four existing commands beyond documentation adjacency.
- No project-key minting logic — `lens-mint-key` owns it; this leaf only consumes whatever seam it shipped.
- No retry/queue infrastructure beyond the integration layer's existing error envelope handling.

## Deliverables

- New runner commands (ensure-style provisioning set + upload) with declarative config entries and scope declarations.
- Write-guard coverage for every write command.
- Machine-readable artifacts for each command's result under `.temp/integrations/lens/`.
- Updated `integrations/lens/README.md` (commands, required scopes, credential sets, upload-route dependency note).
- Secret-env index coherence if any env declaration lane moves (per the `lens-mint-key` seed's rule 7 precedent).

## Inputs Reviewed

- Parent seed `issues/open/wire-lens-review.md` with operator-locked decisions.
- `issues/open/lens-mint-project-key.md` (the partner-key command seam and bootstrap-ordering fork this leaf inherits resolved).
- Grounded live surfaces under `## Grounding Anchors`.

## Findings

- The `/v1` route table (`tamdoma-lens/workers/api/src/v1Routes.ts`) confirms all provisioning routes exist today; only upload is new. Scopes observed in handlers: `domains.read`/`domains.write` (`tamdoma-lens/workers/api/src/handlers/domains.ts`); token exchange narrows requested scopes to the key kind's ceiling (`integrations/lens/README.md`).
- The Lens domain handler treats duplicate domains as `409 DOMAIN_EXISTS` — clean idempotency signal for `domains ensure`.
- Review links: `start_url` must match a project domain, and for a partner mockup host must live inside `/<client_slug>/` (`tamdoma-lens/docs/data-model.md`) — the gallery index satisfies this by construction.
- The runner's auth architecture assumes one credential per profile and performs the project-key exchange before non-doctor commands (`issues/open/lens-mint-project-key.md`). Provisioning commands run when the project (and possibly its key) does not exist yet, so they are partner-key commands by nature — they must ride the seam `lens-mint-key` establishes, which is exactly why that issue is a hard dependency barrier.
- The integration is prod-only with a single `prod` profile (recorded operator decision inherited from `lens-api-docs`).

## Recommended Direction

Follow the lens-mint-key command seam for partner-key-consuming commands and keep the declarative config translation pattern.

Expanded: treat this leaf as "more commands on an existing seam," not new architecture. Provisioning commands are partner-key commands; `upload` authenticates the same way the new route demands (the companion seed proposes project-or-partner bearer with a write scope). Keep responses translated at the boundary per the integration's existing snake_case→camelCase mapping convention, and keep every write behind the existing guard flags.

## Decision Framing

Inherited settled decisions: Lens-native lane; upload via new `/v1` route (no R2 tokens); full auto-provisioning when the project is missing; `lens-mint-key` dependency; write-guard discipline.

Open forks for the consults:

1. Command granularity: five narrow commands vs one composite `publish-prep` command that ensures project+domain+link in a single run — weigh operator ergonomics against the runner's one-command-one-concern precedent.
2. Command naming: `ensure-*` verbs vs noun-first (`project ensure`) — match whatever surface `lens-mint-key` shipped.
3. `client_slug` derivation: reuse Lens-side derivation semantics (`deriveClientSlug`, per-partner collision suffixing) by asking the API, or derive framework-side and pass explicitly — the per-partner unique index makes silent collision behavior a real risk to resolve deliberately.
4. Upload command shape: single-folder sync (delete-and-replace within `/<client_slug>/`) vs additive per-file upload — depends on the final Lens-side route contract; keep the framework side tolerant to whichever lands, and record the chosen semantics in both repos.
5. Review-link lifetime: mint fresh per publish vs reuse an active link (Lens can re-copy active links via `token_enc`) — client-facing URL stability across the operator-gated loop favors reuse; consults decide.

## Detailed Checklist

- [ ] Pre-work gates
  - [ ] Confirm `lens-mint-key` is `D-merge` and record the seam it shipped (command classification, credential resolution) in this leaf's implementation plan.
  - [ ] Confirm the tamdoma-lens `add-mockup-upload` issue's route contract (path, method, auth, body shape) before implementing `upload`; keep `upload` behind a clear `Blocked by` note until the route is deployed.
- [ ] Provisioning commands
  - [ ] `project ensure`: lookup-then-create with `client_slug`; artifact records project id + slug.
  - [ ] `domains ensure`: idempotent on `DOMAIN_EXISTS`; artifact records domain id/host/mode.
  - [ ] `partner ensure-mockup-host`: read, then guarded `PATCH /v1/partner` when absent.
  - [ ] `review-link create` (or reuse per fork 5): guarded write; artifact records the shareable URL and start_url.
- [ ] Upload command
  - [ ] Folder upload against the new route, scoped to `/<client_slug>/`; artifact records uploaded paths and bytes.
- [ ] Cross-cutting
  - [ ] Write guards on every write command with `--confirmed-by-user true` parity.
  - [ ] Scope declarations per command; requested scopes within the partner-key ceiling.
  - [ ] Error envelopes surfaced with full request context per the integration's error conventions.
  - [ ] README updated: command table, credential sets, scopes, upload dependency.
  - [ ] Secret-env index stays coherent (`bun run validators:verify-secret-env-index` if any declaration lane moves).
- [ ] Verification and regression
  - [ ] Credential-missing behavior stays graceful (doctor conventions preserved).
  - [ ] Existing `doctor`/`project`/`pull`/`resolve` behavior byte-stable.
  - [ ] Live smoke against production Lens for read/ensure paths; guarded writes exercised once with operator confirmation.

## Acceptance Criteria

Each command runs against production Lens with credential-tolerant doctor behavior, write-guard parity with resolve, and machine-readable artifacts under .temp/integrations/lens/.

Individually checkable:

1. `project ensure` on a missing project creates it with the expected `client_slug`; on an existing project it is a no-op that reports the same ids.
2. `domains ensure` succeeds idempotently across repeated runs.
3. `review-link create` yields a URL whose `start_url` Lens accepts (inside `/<client_slug>/` on the mockup host).
4. `upload` pushes a fixture folder and the files are served by the Mockups Worker (live-verified once the Lens route is deployed).
5. Every write refused without `--confirmed-by-user true`.
6. README documents all new commands; secret-env verifier passes.

## Constraints And Exclusions

Hard dependency on lens-mint-key merging first; upload blocked on the tamdoma-lens add-mockup-upload route; no R2 credentials in the framework .env.

Inherited bindings: prod-only single profile; boundary translation owns field-shape mapping; plaintext credentials never land in artifacts or logs.

## Done Means

The Lens runner can take a partner from "project doesn't exist" to "client-ready review link over uploaded mockup files" entirely through guarded `bun run integration lens` commands.

## Grounding Anchors

- `integrations/lens/README.md`
- `issues/open/lens-mint-project-key.md`
- `.claude/docs/reference-index.md`
- `issues/open/wire-lens-review.md` (parent seed)
- Sibling repo: `tamdoma-lens/workers/api/src/v1Routes.ts`, `tamdoma-lens/workers/api/src/handlers/domains.ts`, `tamdoma-lens/docs/data-model.md`, `tamdoma-lens/docs/operations.md`

## Doc/Code Tensions

- `integrations/lens/README.md` states R2 write tokens are "issued outside Lens" and documents no upload surface — resolved by the operator electing the new `/v1` upload route (companion seed `tamdoma-lens/issues/open/add-mockup-upload.md`); this README statement must be updated when the route lands.
- The `lens-api-docs` era non-goal "no partner-key-consuming runner command" was already lifted by the `lens-mint-key` seed; this leaf widens that lane and must not re-litigate the seam, only reuse it.
- The observed-symptom wording says `integrations/lens/README.md` documents exactly four commands, but live `integrations/lens/README.md`, `integrations/lens/config.yaml`, and `integrations/lens/index.ts` now declare six because `mint-key` and `rotate-key` have landed. The unresolved symptom is narrower: no runner command yet provisions projects/domains/review links/partner mockup_host or uploads mockup files.
- The checklist asks for "scope declarations per command," but live `integrations/docs/integration-contract.md` and `integrations/_runner.ts` support one integration-wide `auth.required_scopes` set plus command-local exchange for credential-tolerant commands, not declarative per-command auth scopes.
- The brief's noun-first command examples such as `project ensure` and `domains ensure` are planning shorthand, not implementable runner syntax: `integrations/_runner.ts` consumes exactly one command positional after the integration slug, so new commands must be single flat tokens declared in `integrations/lens/config.yaml` and exported by `integrations/lens/index.ts`.
- The artifact expectation under `.temp/integrations/lens/<project-id>/` fits existing project-scoped reads, but bootstrap/provisioning commands may run before `LENS_PROJECT_ID_PROD` exists; live runner scoping in `integrations/_runner.ts` and `integrations/lens/shared.ts` means those commands should avoid `artifactScopedCommands` until they can write their own project-known artifacts after the API returns an id.

## Addendum Log

- 2026-07-02: Materialized from parent seed `issues/open/wire-lens-review.md`; the pre-seed planning grill (6 AskUserQuestion rounds) resolved all material fuzz and its answers are integrated above as operator-locked decisions.
