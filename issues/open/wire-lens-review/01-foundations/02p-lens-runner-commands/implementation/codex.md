# Position

Codex's implementation position is that this leaf is executable only after the shared `implementation/plan.md` is migrated from the synthesized planning decision; the current implementation brief is still scaffold text, while `planning/plan.md` contains the approved four-command contract. The lifecycle is already `I-draft`, so the right implementation-consult move is to preserve the planning decision, flag the stale execution brief, and turn it into the first implementation-synthesis repair rather than letting implementation drift from the scaffold.

The code change should be narrow: add four Lens command modules, register them, document them, and extend the existing Lens tests. The runner already dispatches one flat `<integration> <command>` token, already enforces static write guards, and already supports command-owned credential tolerance plus optional artifact scoping, so this issue should reuse those seams instead of changing runner grammar or inventing a declarative command model (`integrations/_runner.ts`, `integrations/_internal/types.ts`, `integrations/docs/integration-contract.md`).

The implementation should keep all four new commands out of `artifactScopedCommands`. Artifact scoping calls `resolveLensArtifactId`, which reads `LENS_PROJECT_ID_PROD`; `ensure-project` is explicitly the command that can establish the project id, so scoped dispatch would break the bootstrap path before command code runs (`integrations/_runner.ts`, `integrations/lens/shared.ts`).

The live Lens `/v1` contract still supports the four provisioning surfaces: `GET|POST /v1/projects`, `GET|POST /v1/projects/{projectId}/domains`, `GET|POST /v1/projects/{projectId}/review-links`, `GET|PATCH /v1/partner`, and `POST /v1/auth/token`; the sibling route table and production OpenAPI both agree on those paths (`C:/Code/tamdoma-lens/workers/api/src/v1Routes.ts`, live production contract `GET /v1/schema` -> `GET /v1/openapi.json`).

# Recommended Direction

First synthesize `implementation/plan.md` from `planning/plan.md`, because the shared execution plan is the contract implement-issue will consume. That migration should copy the settled four-command scope, live production OpenAPI confirmation, command classifications, artifact policy, docs/tests obligations, and the explicit non-goal that upload moved to leaf 06.

Then implement the four commands as sibling modules under `integrations/lens/commands/`:

- `ensure-project`: exchange the partner key command-locally for `projects.read` and `projects.write`; list projects; match by `name` or returned `client_slug`; create via `POST /v1/projects` with `{ name }` only when absent; print the returned one-time project key through `printLensKeyReveal`; return and persist only project id, `client_slug`, masked key metadata, and artifact paths. The Lens API derives `client_slug` server-side and project creation returns `{ project, apiKey }` with one-time plaintext only on create (`C:/Code/tamdoma-lens/workers/api/src/handlers/projects.ts`, live production contract `GET /v1/schema` -> `GET /v1/openapi.json`, `integrations/lens/shared.ts`).
- `ensure-domain`: exchange the partner key for `domains.read` and `domains.write`; use project id from an explicit flag or an already-known env value; post `{ host, mode }`; treat `409 DOMAIN_EXISTS` as idempotent success only after confirming the error code, not by swallowing arbitrary 409s. The Lens domain handler normalizes host input and emits `DOMAIN_EXISTS` for existing project-domain pairs (`C:/Code/tamdoma-lens/workers/api/src/handlers/domains.ts`).
- `ensure-mockup-host`: exchange the partner key for `partner.read` and `partner.write`; read `/v1/partner`; if `mockup_host` is absent, patch it from an explicit `--mockup-host`; if it is present, report the current value without overwriting. The partner self endpoint requires a partner principal and supports `mockup_host` on the guarded PATCH body (`C:/Code/tamdoma-lens/workers/api/src/handlers/partnerSelf.ts`).
- `ensure-review-link`: exchange the partner key for `review-links.read` and `review-links.write`; list active links; reuse a link whose `startUrl` exactly matches the desired gallery index; otherwise create one with `{ startUrl, label? }`; return the shareable URL and start URL. Lens validates mockup-host start URLs against the project's `client_slug` path and emits `START_URL_NOT_ALLOWED` for invalid locations (`C:/Code/tamdoma-lens/workers/api/src/handlers/reviewLinks.ts`).

Registration should be boring and explicit: add the four names to `integrations/lens/config.yaml`, import them in `integrations/lens/index.ts`, add them to `commands`, add all four to `writeCommands`, add all four to `credentialTolerantCommands`, and do not add them to `artifactScopedCommands`. This matches the existing `mint-key` and `rotate-key` command-local partner exchange pattern (`integrations/lens/index.ts`, `integrations/lens/commands/mint-key.ts`, `integrations/lens/commands/rotate-key.ts`).

For response handling, prefer typed boundary parsers in `integrations/lens/shared.ts`: parse Lens snake_case once at the command boundary, return camelCase result objects to the framework, and keep plaintext credentials out of returned JSON and artifacts. Existing key handling already proves the terminal-only reveal pattern and tests plaintext-free result/error behavior (`integrations/lens/shared.ts`, `integrations/tests/lens.test.ts`).

For artifacts, add one small command-owned helper rather than changing runner scoping: write `<command>.latest.json` under `.temp/integrations/lens/` when no project id exists yet, and under a command-created `.temp/integrations/lens/<project-id>/` directory once the command has a project id. The runner's scoped artifact helper is intentionally not the right primitive for bootstrap commands because it resolves the project id before dispatch (`integrations/_runner.ts`, `integrations/lens/shared.ts`).

# Risks

The shared execution brief is stale. If implement-issue runs before `implementation/plan.md` is synthesized, the executor may follow placeholder text instead of the approved four-command planning decision.

`lensRequestJson` currently reports only the API error code/message via `describeHttpError`, while the planning checklist asks `ensure-review-link` to surface `START_URL_NOT_ALLOWED` with request context. The smallest safe fix is not a broad error-stack rewrite; it is a focused Lens-command helper that wraps the route, method, and non-secret request body around provisioning write failures without including API keys or one-time project keys (`integrations/lens/shared.ts`, `integrations/_internal/errors.ts`).

`ensure-project` has the highest secret-handling risk because `POST /v1/projects` returns a one-time project API key on the create path. The command must treat that key exactly like `mint-key` and `rotate-key`: print once to terminal, never include it in result JSON, artifact JSON, README examples, thrown errors, or test snapshots (`integrations/lens/shared.ts`, `integrations/lens/commands/mint-key.ts`, `integrations/tests/lens.test.ts`).

Idempotence can be faked too easily. `ensure-domain` should verify the duplicate-domain code before accepting a 409; `ensure-review-link` should compare normalized `startUrl` values rather than merely reusing any active link; `ensure-project` should match concrete project fields and then report the chosen id.

The production API may drift again. The implementation plan should keep the pre-work gate that fetches `GET /v1/schema` and follows `openapi` before coding or smoke testing, because the runner is coupling directly to live `/v1` shapes.

# Simpler Alternative

The only simpler acceptable path is to implement just the minimum four modules plus registration, README entries, and targeted tests, with no new shared abstraction beyond boundary parsers and the tiny artifact writer. Do not add a composite provisioning command, runner subcommands, a generic per-command scope registry, env writing, upload behavior, or Lens-side routes in this leaf.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized planning brief before execution.
- [ ] Re-fetch `GET /v1/schema` and `GET /v1/openapi.json`; pin the exact request/response shapes the command parsers expect.
- [ ] Add typed parsers/results in `integrations/lens/shared.ts` only for the new project, domain, partner, review-link, and project-create-key responses.
- [ ] Add a command-owned artifact helper that can write unscoped and project-subdir JSON without using `artifactScopedCommands`.
- [ ] Implement `ensure-project` with partner-key exchange, lookup-before-create, server-owned `client_slug`, one-time key reveal, plaintext-free JSON/artifact output, and no `.env` writes.
- [ ] Implement `ensure-domain` with partner-key exchange, explicit project id source, exact `{ host, mode }` body, and `DOMAIN_EXISTS` idempotence.
- [ ] Implement `ensure-mockup-host` with partner-key exchange, read-before-patch, explicit `--mockup-host`, and no overwrite of existing values.
- [ ] Implement `ensure-review-link` with partner-key exchange, exact active-link reuse, create-on-miss, and focused request-context errors for `START_URL_NOT_ALLOWED`.
- [ ] Register all four commands in `integrations/lens/config.yaml` and `integrations/lens/index.ts`; add all four to `writeCommands` and `credentialTolerantCommands`; leave `artifactScopedCommands` unchanged.
- [ ] Update `integrations/lens/README.md` for command usage, requested scopes, credential sets, artifact outputs, and the one-time reveal behavior.
- [ ] Extend `integrations/tests/lens.test.ts` for registration, write guards, partner-key exchange scopes, idempotent no-op paths, artifact shape, and plaintext-free result/error behavior.
- [ ] Run the Lens integration tests and the relevant integration verification script before handing off to check-issue.

## Rebuttal Addendum

Claude is right that the implementation should stay mechanical and command-shaped: the existing runner already gives every unscoped command the integration-base `artifactDir`, already gates `writeCommands`, and already lets credential-tolerant commands perform their own partner-key exchange (`integrations/_runner.ts`, `integrations/docs/integration-contract.md`). I also agree that `ensure-project` needs a separate create-response parser instead of reusing `parseLensApiKeyReveal`, because the live project-create response carries project data plus a differently shaped `apiKey` reveal object (`C:/Code/tamdoma-lens/workers/api/src/handlers/projects.ts`, `integrations/lens/shared.ts`).

The part I would change in Claude's recommendation is the overwrite lane for `ensure-mockup-host`. The planning decision says this command reads the partner record and sets `mockup_host` when absent; it does not require an overwrite feature in this leaf, and the existing partner PATCH endpoint will update `mockup_host` if asked (`issues/open/wire-lens-review/01-foundations/02p-lens-runner-commands/planning/plan.md`, `C:/Code/tamdoma-lens/workers/api/src/handlers/partnerSelf.ts`). Adding `--force true` expands the command from idempotent ensure into mutable partner-settings management. The safer implementation contract is: require `--mockup-host` or `--host`, patch only when the current value is null, and fail loudly with the current value when it is already set. If overwrite is desired, synthesis should name that as an explicit scope expansion instead of smuggling it in as a flag.

I partially accept Claude's `ensure-domain` correction. If the command's job is specifically "register the partner mockup host as a project domain," then reading `/v1/partner` before posting the domain is coherent and should be recorded as an implementation-plan scope correction: `ensure-domain` needs `partner.read` in addition to `domains.write`, and it should fail with a prerequisite message when `mockup_host` is absent (`issues/open/wire-lens-review/01-foundations/02p-lens-runner-commands/planning/plan.md`, `C:/Code/tamdoma-lens/workers/api/src/handlers/partnerSelf.ts`, `C:/Code/tamdoma-lens/workers/api/src/handlers/domains.ts`). I would not add broad `--host`/`--mode` behavior unless synthesis chooses it explicitly; the current issue is the mockup-host review path, and domain mode can be a fixed `exact` unless the approved plan says otherwise.

I would tighten Claude's `lensRequestJsonAllowing` idea. The current `lensRequestJson` throws a plain `Error` built from `describeHttpError`, which is not enough for the planned `DOMAIN_EXISTS` and `START_URL_NOT_ALLOWED` handling because command code needs status, code, message, route, method, and a non-secret request body (`integrations/lens/shared.ts`, `integrations/_internal/errors.ts`). The smallest safe helper is a status-aware Lens HTTP error or response helper, not an "allowed error" wrapper that turns matching failures into success. `ensure-domain` can then catch only that typed error when `status === 409` and `code === "DOMAIN_EXISTS"`; every other error propagates with context.

I would also remove the conditional `--client-slug` suggestion. The planning synthesis and the live contract both say create sends `{ name }` and Lens derives `client_slug`; if the implementation-time OpenAPI reconfirmation shows that changed, the correct move is to update the implementation plan before coding, not ship a dormant flag for a contract that does not exist today (`issues/open/wire-lens-review/01-foundations/02p-lens-runner-commands/planning/plan.md`, live production contract `GET /v1/schema` -> `GET /v1/openapi.json`).

The best synthesis is therefore mostly Claude's mechanical sequencing with four guardrails: no `--force` overwrite in `ensure-mockup-host`, make `ensure-domain`'s partner read an explicit scope correction if adopted, replace `lensRequestJsonAllowing` with typed status-aware error context, and keep project slug creation server-owned with no conditional input flag. That keeps the implementation narrow while satisfying the planning brief's actual bootstrap and idempotence requirements.

## Addendum Log

- 2026-07-02: Scaffold created during wire-lens-review series materialization.
- 2026-07-05: Codex independent implementation position written from the implementation scaffold, synthesized planning plan, live framework Lens runner surfaces, sibling Lens `/v1` source, and production OpenAPI confirmation; Claude implementation position not read.
- 2026-07-05: Codex implementation rebuttal written against Claude's independent implementation position only; Claude's rebuttal addendum was not read.
