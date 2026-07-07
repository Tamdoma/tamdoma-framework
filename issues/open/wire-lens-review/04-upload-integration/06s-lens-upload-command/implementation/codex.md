# Position

Codex supports implementing this leaf now as a narrow Lens integration addition: one `upload` command module, one multipart-aware shared helper lane, registration/config/docs/test updates, and live verification through the existing `dev-lens-connector` publish path. The runner already owns command dispatch, write guarding, artifact directory resolution, profile resolution, and runner-managed token exchange, so the implementation should reuse those seams rather than introduce command-specific runners or direct connector-to-Lens HTTP calls. `integrations/_runner.ts`; `integrations/_internal/types.ts`; `integrations/lens/index.ts`; `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

The implementation should treat the planning synthesis as settled: `upload` is a mirror publish over the deployed `GET`/`POST`/`DELETE /v1/projects/{projectId}/mockups` route family, not an additive-only upload and not an R2 credential path. Production OpenAPI confirms the three operations, multipart field-name-as-path POST shape, 10MB per-file limit, 200-file and 50MB batch limits, and single-path DELETE; the sibling Lens handler and scopes file confirm server-derived tenancy and `mockups.read`/`mockups.write` enforcement. `Live production contract: GET /v1/openapi.json`; `../tamdoma-lens/workers/api/src/handlers/mockups.ts`; `../tamdoma-lens/workers/api/src/scopes.ts`

The main implementation risk is accidental overreach. The host framework has no command-specific scope primitive, so adding `mockups.read` and `mockups.write` to `auth.required_scopes` is the local-fit change even though it means all runner-managed Lens commands request the broader project-key scope set. Project keys can receive those scopes, and inventing per-command auth now would be a larger integration contract change than this leaf needs. `integrations/lens/config.yaml`; `integrations/_runner.ts`; `../tamdoma-lens/workers/api/src/scopes.ts`

# Recommended Direction

Implement `integrations/lens/commands/upload.ts` as a deterministic mirror command:

- Parse `--dir <folder>` and rely on the existing write guard by registering `upload` in `writeCommands`; do not make it credential-tolerant or artifact-scoped. `integrations/_runner.ts`; `integrations/lens/index.ts`
- Resolve the project id with `getLensProjectId`, use runner-managed `ctx.agentToken`, and call `lensProjectRoute(projectId, '/mockups')` for list/upload/delete. `integrations/lens/shared.ts`
- Enumerate the local directory recursively, normalize to POSIX relative paths, sort deterministically, reject an empty set, and prevalidate the whole set before the first network call. Validation should mirror the Lens path and content rules: no encoded separators, no backslashes, no trailing slash object paths, no empty file, no `..` segment, supported extensions only, max 10MiB per file, batches no larger than 200 files or 50MiB. `../tamdoma-lens/packages/shared/src/mockupPath.ts`; `../tamdoma-lens/workers/api/src/handlers/mockups.ts`
- Add one multipart helper in `integrations/lens/shared.ts` that lets fetch set the multipart boundary and reuses the Lens error-envelope reader for typed failures; do not set a JSON `content-type` header for `FormData`. `integrations/lens/shared.ts`; `../tamdoma-lens/docs/api.md`
- Reconcile in the settled order: `GET` remote-before, `POST` every local batch, delete paths in `remoteBefore - localSet`, `GET` remote-after, then fail unless `remoteAfter` exactly equals the local path set. The delete set must be derived from the captured before-state, not from a second remote listing. `../tamdoma-lens/workers/api/src/handlers/mockups.ts`; `Live production contract: GET /v1/openapi.json`
- Write `.temp/integrations/lens/<project-id>/upload.latest.json` via `writeLensCommandArtifact` with `ok`, `action`, `projectId`, `sourceDir`, `written` path/byte rows, `deleted`, `remoteBefore`, `remoteAfter`, `batches`, `totalBytes`, and no credential material. `integrations/lens/shared.ts`

Update the surrounding surfaces only where the command contract requires it: import/register `upload`, append it to `commands` and `writeCommands`, add `mockups.read` and `mockups.write` to Lens required scopes, document the command and mirror semantics in the README, and extend the Lens tests. `integrations/lens/index.ts`; `integrations/lens/config.yaml`; `integrations/lens/README.md`; `integrations/tests/lens.test.ts`

# Risks

- Multipart transport can regress if it reuses the JSON helper unchanged, because the JSON helper sets `content-type: application/json`; the upload helper must leave the boundary to fetch. `integrations/lens/shared.ts`
- The connector fixture runner currently uses the live `integrations/lens/config.yaml` as its negative upload-unavailable fixture; adding `upload` will make that negative case pass unless the test is changed to use an inline config without upload for the unavailable case. `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`; `integrations/lens/config.yaml`
- Final equality can fail after successful POST and DELETE when Lens reports drift or a delete fails; that must be a loud command failure with method, route, status, and response body, not an `ok: true` artifact. `../tamdoma-lens/workers/api/src/handlers/mockups.ts`; `integrations/lens/shared.ts`
- Local validation will necessarily duplicate the Lens shared path rules inside this repo; keep it small, pure, and covered by tests rather than introducing a cross-repo dependency. `../tamdoma-lens/packages/shared/src/mockupPath.ts`; `integrations/tests/lens.test.ts`
- Adding mockup scopes to global Lens `auth.required_scopes` may expose stale project keys whose scope ceiling predates the deployed route; if token exchange denies the scopes, the command should fail with the exchange context instead of falling back to partner auth or R2. `integrations/lens/config.yaml`; `../tamdoma-lens/workers/api/src/scopes.ts`

# Simpler Alternative

The only smaller implementation would be POST-only upload without prune or final equality. I do not recommend it because it fails the stale-file acceptance criterion and leaves `connectors/publish` unable to prove that a republish removed old variants. `issues/open/wire-lens-review/04-upload-integration/06s-lens-upload-command/planning/plan.md`; `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

A second tempting shortcut is to make the connector perform direct HTTP upload itself. I reject that because the connector contract explicitly routes Lens access through `bun run integration lens ...`, while integration commands own credentials, scopes, artifacts, and write guards. `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`; `integrations/_runner.ts`

# Checklist

- [ ] Re-fetch production OpenAPI before coding and record whether the deployed mockups route still matches the planning contract.
- [ ] Add `integrations/lens/commands/upload.ts` with `--dir` parsing, project id resolution, local enumeration, prevalidation, batching, remote-before listing, batched POST, remote-before-derived deletes, final listing, and exact set equality.
- [ ] Add shared helpers in `integrations/lens/shared.ts` for multipart JSON responses and pure local mockup file validation/batching; keep existing JSON command helpers stable.
- [ ] Register `upload` in `integrations/lens/index.ts`, append it to `writeCommands`, leave `credentialTolerantCommands` and `artifactScopedCommands` unchanged, and add it to `integrations/lens/config.yaml`.
- [ ] Add `mockups.read` and `mockups.write` to `auth.required_scopes` in `integrations/lens/config.yaml`.
- [ ] Update `integrations/lens/README.md` with the upload command, mockup scopes, write-guard wording, and mirror semantics: callers pass the complete intended serving set.
- [ ] Extend `integrations/tests/lens.test.ts` for registration, write guard refusal, happy-path mirror, multipart field-name-as-path request shape, prevalidation zero-network failures, batch splitting, prune failure, equality failure, artifact shape, and plaintext-free errors.
- [ ] Update `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` so the unavailable fixture uses an inline config without `upload`, while the live config now passes the availability gate.
- [ ] Run `bun test integrations/tests/lens.test.ts`, `bun run integrations:verify`, `bun run test:lens-connector`, and `bun run hooks:typecheck`.
- [ ] Run the live smoke required by the implementation plan: upload a fixture, verify served bytes through the Mockups Worker, republish with one removed file, and confirm no stale path remains.

## Rebuttal Addendum

Claude's implementation position is aligned with the planning synthesis and with the framework's actual Lens integration seams. I would adopt its main refinements into the implementation plan: use the runner-level exchange as the only auth path, route mockup list/delete through the typed Lens error-envelope helper, add exactly one multipart helper that does not set `content-type`, and keep enumeration, validation, batch splitting, and set diffing as small exported helpers so the Lens test suite can cover them without fetch-heavy setup. `integrations/_runner.ts`; `integrations/lens/shared.ts`; `integrations/tests/lens.test.ts`

The strongest addition in Claude's pass is the cross-command scope warning. Because `runIntegrationCli` exchanges every non-credential-tolerant Lens command with the full `config.auth.required_scopes` list, adding `mockups.read` and `mockups.write` is not isolated to `upload`. That does not change the recommendation, because the repo has no command-specific scope primitive and the planning brief already settled runner-managed project-key exchange, but it makes the live key-ceiling pre-work gate mandatory before implementation proceeds. `integrations/_runner.ts`; `integrations/lens/config.yaml`; `../tamdoma-lens/workers/api/src/scopes.ts`

I also agree with Claude's transport split, with one scope boundary: the new multipart helper should stay purpose-sized for the POST batch body and should share only the existing Lens error-envelope machinery, not introduce a parallel generic HTTP client. Existing JSON helpers set JSON bodies and content type, while the deployed route requires multipart field names to be relative mockup paths and fetch must own the boundary header. `integrations/lens/shared.ts`; `Live production contract: GET /v1/openapi.json`; `../tamdoma-lens/docs/api.md`

The only point I would sharpen is that the connector fixture gate update is not optional test polish. Once `upload` is declared in `integrations/lens/config.yaml`, the current `upload-unavailable` fixture that reads the live config will stop representing the unavailable state. The implementation checklist must require switching that negative fixture to an inline no-upload config while keeping the live config on the available path. `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`; `integrations/lens/config.yaml`

No user-facing fork remains from the two implementation positions. The synthesized execution plan should merge Claude's helper names and scope-risk wording with Codex's earlier fixture-gate and exact remote-after evidence requirements, then proceed as the narrow mirror-publish implementation.

## Addendum Log

- 2026-07-07: Codex wrote the implementation rebuttal addendum, converging with Claude's runner-seam implementation shape while making the cross-command scope gate and connector fixture update explicit.
- 2026-07-07: Codex wrote the independent implementation position, grounding upload as a narrow Lens integration command over the deployed mockups route and flagging the connector fixture negative-case update.
- 2026-07-05: Scaffold created during the operator-directed series restructure that split the upload command out of leaf 02.
