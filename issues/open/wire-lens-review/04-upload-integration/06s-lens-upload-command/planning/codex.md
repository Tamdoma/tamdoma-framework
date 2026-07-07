# Position

Codex recommends treating this leaf as newly unblocked for planning, because the production Lens contract now exposes the mockup publishing surface the planning brief was waiting for: `GET /v1/schema` points to `/v1/openapi.json`, and the live OpenAPI includes `GET`, `POST`, and `DELETE /v1/projects/{projectId}/mockups` with `mockups.read`/`mockups.write` scope requirements. `Live production contract: GET /v1/schema -> GET /v1/openapi.json`

The current planning brief should not be synthesized as-is, because its blocker text still says no production upload route exists as of 2026-07-05, while the live route is present on 2026-07-07. `issues/open/wire-lens-review/04-upload-integration/06s-lens-upload-command/planning/plan.md`; `Live production contract: GET /v1/openapi.json`

The important remaining planning decision is not "wait for a route"; it is "compose the upload command over the route family without weakening the stale-file acceptance bar." The live API's `POST` behavior overwrites paths that are included in the multipart batch, but it does not delete paths omitted from that batch. `../tamdoma-lens/workers/api/src/handlers/mockups.ts`; `../tamdoma-lens/docs/api.md`; `Live production contract: GET /v1/openapi.json`

That means a POST-only `upload` command would fail the leaf's own acceptance criterion that a republish leaves no stale files visible. `issues/open/wire-lens-review/04-upload-integration/06s-lens-upload-command/planning/plan.md`; `../tamdoma-lens/workers/api/src/handlers/mockups.ts`

The smallest route-faithful shape is a reconciliation command: list current remote paths with `GET`, upload the local file set with one or more multipart `POST` batches, delete remote paths absent from the local set with `DELETE ?path=...`, then list again and require remote paths to exactly match the local relative-path set. `../tamdoma-lens/docs/api.md`; `../tamdoma-lens/workers/api/src/handlers/mockups.ts`

That is a change in interpretation from the brief's "no client-side diffing" exclusion, but it is not an R2 fallback or a made-up transport: the landed Lens contract explicitly declares `GET`, `POST`, and `DELETE` as the machine mockup publishing surface, and Lens operations say callers never hold R2 credentials. `../tamdoma-lens/docs/operations.md`; `Live production contract: GET /v1/openapi.json`

# Recommended Direction

Rewrite the planning synthesis around the landed `/v1/projects/{projectId}/mockups` contract and keep the stale-file-prevention acceptance bar intact. `Live production contract: GET /v1/openapi.json`

Implementation planning should specify `integrations/lens/commands/upload.ts` as a thin runner command, registered in `integrations/lens/index.ts` and `integrations/lens/config.yaml`, using the existing runner write guard and artifact conventions instead of a parallel command path. `integrations/_runner.ts`; `integrations/lens/index.ts`; `integrations/lens/config.yaml`; `integrations/lens/shared.ts`

The command should require `--source-dir <path>` and no caller-supplied client slug. The project id should continue to come from `LENS_PROJECT_ID_PROD`, and the Lens API should continue to derive the partner/client-slug R2 prefix from the project row. `integrations/lens/shared.ts`; `../tamdoma-lens/workers/api/src/handlers/mockups.ts`; `../tamdoma-lens/docs/operations.md`

The command should be a guarded write command: `bun run integration lens upload --source-dir <dir> --confirmed-by-user true`. `integrations/_runner.ts`; `integrations/lens/index.ts`

Because the live route requires `mockups.read` for listing and `mockups.write` for upload/delete, the implementation plan should either add those scopes to the Lens project-token session exchange or introduce a command-local project-token exchange only if the global scope list would break existing commands. The current runner has integration-level `auth.required_scopes`, not command-specific non-bootstrap scopes. `integrations/_runner.ts`; `integrations/lens/config.yaml`; `Live production contract: GET /v1/openapi.json`

Codex favors the lower-structure option first: update `auth.required_scopes` to include `mockups.read` and `mockups.write`, then verify the existing `project`, `pull`, and `resolve` commands still exchange successfully with the production project key. `integrations/lens/config.yaml`; `integrations/_runner.ts`

If the current project key cannot receive those scopes, the implementation should stop and make the key/permission mismatch explicit rather than silently falling back to partner auth or direct R2 writes. `integrations/lens/README.md`; `../tamdoma-lens/docs/operations.md`

The command's reconciliation order should be:

1. Resolve and enumerate the local source directory into normalized relative paths with byte counts.
2. Reject an empty local set before network calls, because the server rejects empty batches and deleting everything is not this leaf's stated behavior. `Live production contract: GET /v1/openapi.json`
3. `GET /v1/projects/{projectId}/mockups` to capture the remote-before set. `Live production contract: GET /v1/openapi.json`
4. `POST /v1/projects/{projectId}/mockups` in batches that respect 200 files, 50MB aggregate, and 10MB per-file limits. `Live production contract: GET /v1/openapi.json`; `../tamdoma-lens/docs/api.md`
5. `DELETE /v1/projects/{projectId}/mockups?path=<remote-only-path>` for every remote path absent locally. `Live production contract: GET /v1/openapi.json`; `../tamdoma-lens/workers/api/src/handlers/mockups.ts`
6. `GET` again and fail if the remote-after set differs from the local set.
7. Write `upload.latest.json` through the existing Lens command artifact helper with `projectId`, source root, route, written paths, deleted paths, byte counts, remote-before paths, and remote-after paths, with no credential material. `integrations/lens/shared.ts`

The connector publish subroutine should remain the orchestrator of the review round: generate gallery, call `bun run integration lens upload`, ensure the review link, fetch one just-uploaded URL, and write `_lens-review/round-NNN/publish.json`. `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`; `.claude/skills/dev-lens-connector/SKILL.md`

The upload command should not write `_lens-review/` state directly; that durable review state belongs to `dev-lens-connector`, while `.temp/integrations/lens/` is the integration scratch/artifact surface. `.claude/skills/dev-lens-connector/SKILL.md`; `integrations/lens/shared.ts`

# Risks

The live API is additive/overwrite on `POST`; stale-file prevention only holds if the runner composes `GET` and `DELETE` around `POST` and verifies the final set. `../tamdoma-lens/workers/api/src/handlers/mockups.ts`; `Live production contract: GET /v1/openapi.json`

There is a transient state risk if upload succeeds and one of the cleanup deletes fails. The command should fail loudly with the failed method, path, status, response body, and artifacted before/after evidence; it should not report success while stale paths remain. `integrations/lens/shared.ts`; `../tamdoma-lens/docs/api.md`

The scope change may expose project-key drift: older or currently minted project keys may not grant `mockups.read`/`mockups.write`, and adding those scopes globally may affect existing project-token commands. `integrations/lens/config.yaml`; `integrations/_runner.ts`

Batching is real, not theoretical: the OpenAPI caps each batch at 200 files, 50MB aggregate, and 10MB per file, so a folder walker that assumes one request per publish will be brittle. `Live production contract: GET /v1/openapi.json`; `../tamdoma-lens/docs/api.md`

The brief's current `Status: Blocked` text has become stale. Leaving that text untouched during synthesis would mislead the implementer into waiting for a route that is already deployed. `issues/open/wire-lens-review/04-upload-integration/06s-lens-upload-command/planning/plan.md`; `Live production contract: GET /v1/openapi.json`

The `dev-lens-connector` publish gate currently only checks whether `upload` appears in `integrations/lens/config.yaml`, so the upload command's registration must be paired with tests that prove the command actually performs the required reconciliation. `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`; `integrations/lens/config.yaml`

# Simpler Alternative

The tempting simpler alternative is a POST-only command that uploads the local files and records the returned `written` array. That is not sufficient for this leaf because removed variant files would remain served by the Mockups Worker after a republish. `issues/open/wire-lens-review/04-upload-integration/06s-lens-upload-command/planning/plan.md`; `../tamdoma-lens/workers/mockups/src/index.ts`

The only acceptable POST-only path would be an explicit operator-approved scope reduction that changes the stale-file acceptance criterion. Codex does not recommend that reduction because the live API already exposes the list/delete primitives needed to preserve the original acceptance bar. `../tamdoma-lens/docs/api.md`; `Live production contract: GET /v1/openapi.json`

# Checklist

- [ ] Update the synthesized planning brief's blocker: route absence is no longer the blocker; the remaining decision is how the runner composes the landed mockups route family. `Live production contract: GET /v1/openapi.json`
- [ ] Record the doc/code tension that the 2026-07-05 brief says no upload route exists, while the 2026-07-07 production OpenAPI lists `/v1/projects/{projectId}/mockups`. `issues/open/wire-lens-review/04-upload-integration/06s-lens-upload-command/planning/plan.md`; `Live production contract: GET /v1/openapi.json`
- [ ] Plan `integrations/lens/commands/upload.ts` as a guarded write command and register it in both the module command map and `commands:` config list. `integrations/lens/index.ts`; `integrations/lens/config.yaml`
- [ ] Decide session scope implementation before code: prefer adding `mockups.read`/`mockups.write` to `auth.required_scopes`, with live verification that existing project-token commands still exchange. `integrations/lens/config.yaml`; `integrations/_runner.ts`
- [ ] Specify local enumeration rules: recursive files only, relative POSIX-style paths, no empty directory upload, byte counts recorded, and route validation allowed to own extension/path enforcement. `Live production contract: GET /v1/openapi.json`
- [ ] Specify reconciliation semantics: remote-before list, multipart upload batches, delete remote-only paths, remote-after list, exact set equality required for success. `../tamdoma-lens/docs/api.md`; `../tamdoma-lens/workers/api/src/handlers/mockups.ts`
- [ ] Specify artifact shape in `.temp/integrations/lens/<project-id>/upload.latest.json`: action, projectId, sourceDir, route, written, deleted, uploaded paths with bytes, remoteBefore, remoteAfter, and no secret-bearing fields. `integrations/lens/shared.ts`
- [ ] Extend `integrations/tests/lens.test.ts` for registration, write guard refusal, multipart field-name-as-path request shape, batching limits, stale deletion, exact remote-after verification, artifact contents, and HTTP error context. `integrations/tests/lens.test.ts`
- [ ] Update `integrations/lens/README.md` with the upload command, required scopes, multipart route shape, reconciliation behavior, and the corrected statement that framework callers publish through `/v1/projects/:projectId/mockups` without R2 credentials. `integrations/lens/README.md`; `../tamdoma-lens/docs/operations.md`
- [ ] Update or preserve the `dev-lens-connector` publish contract so it dispatches `bun run integration lens upload --source-dir <generated-publish-folder> --confirmed-by-user true` and continues to own review-state writes and identity round-trip verification. `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`
- [ ] Verify with `bun test integrations/tests/lens.test.ts`, `bun run integrations:verify`, and `bun run test:lens-connector`; then run a live smoke against production Lens: upload fixture, confirm served file, republish with one file removed, confirm no stale file remains, and run the full publish lane. `package.json`; `integrations/tests/lens.test.ts`; `.claude/skills/dev-lens-connector/SKILL.md`

## Rebuttal Addendum

Claude's independent position is directionally correct on the changed blocker: the route is now merged, deployed, and visible through production OpenAPI, so synthesis should clear the stale `Status: Blocked` text rather than preserving a wait state. `Live production contract: GET /v1/openapi.json`; `../tamdoma-lens/workers/api/src/v1Routes.ts`; `../tamdoma-lens/workers/api/src/openapi.json`

I also accept Claude's core "mirror publish" interpretation. The route that landed is not a single folder-replacement endpoint, but `GET` plus multipart `POST` plus per-path `DELETE` is the route family's designed replacement mechanism; using those three methods together is not a forbidden fallback and does not introduce R2 credential handling. `../tamdoma-lens/docs/api.md`; `../tamdoma-lens/docs/operations.md`; `../tamdoma-lens/workers/api/src/handlers/mockups.ts`

Claude's auth argument is stronger than my initial uncertainty. The sibling Lens scope ceiling now confirms `mockups.read` and `mockups.write` are grantable to project keys, so the implementation plan should prefer extending `integrations/lens/config.yaml` `auth.required_scopes` and using the existing runner-managed project-key exchange. `../tamdoma-lens/workers/api/src/scopes.ts`; `integrations/_runner.ts`; `integrations/lens/config.yaml`

The synthesis should still retain the auditability pieces from Codex's initial position. A successful command should capture `remoteBefore`, uploaded/written paths with byte counts, deleted remote-only paths, `remoteAfter`, and an exact final-set equality check, because without the final `GET` a failed or partial prune can look like success while stale files remain served. `../tamdoma-lens/workers/api/src/handlers/mockups.ts`; `../tamdoma-lens/workers/mockups/src/index.ts`; `integrations/lens/shared.ts`

I am persuaded by Claude that a local all-or-nothing pre-validation pass belongs in the implementation plan, provided the server remains the source of truth. The runner should preflight the known landed contract - relative path normalization, allowed extensions, non-empty files, 10 MiB file limit, 200-file and 50 MiB batch limits - so it can fail before any network write when the folder is obviously invalid. It should not drift into a second independent upload policy beyond the pinned OpenAPI/shared mockup path contract. `Live production contract: GET /v1/openapi.json`; `../tamdoma-lens/packages/shared/src/mockupPath.ts`; `../tamdoma-lens/workers/api/src/handlers/mockups.ts`

The one small command-surface fork should be settled explicitly. My initial `--source-dir` spelling is descriptive, but Claude's `--dir` fits the existing Lens command flag style better: current commands use short single-noun flags such as `--id`, `--name`, and `--host`, with hyphenation reserved for an actually ambiguous compound such as `--start-url`. Synthesis should choose `--dir <folder>` and make the publish subroutine use exactly that spelling. `integrations/lens/README.md`; `integrations/tests/lens.test.ts`; `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

Claude is also right that the README correction should be factual, not theatrical: the current `integrations/lens/README.md` does not contain the old "R2 write tokens are issued outside Lens" sentence. The implementation plan should require documenting the new upload command and no-R2-caller contract, and record the stale-text removal as a no-op if the text remains absent. `integrations/lens/README.md`; `../tamdoma-lens/docs/operations.md`

Net: converge on Claude's mirror-publish shape, with Codex's before/after reconciliation evidence and final equality check retained as acceptance-critical. No operator choice is needed for planning synthesis.

Second round, responding to Claude's rebuttal-of-rebuttal: Claude's extra delete-set clarification is correct and should be pinned in synthesis. Compute `toDelete` from `remoteBefore - localSet`, upload the full local set, delete those pre-existing remote-only paths, then perform one final `GET` and require exact equality with the local set; if the final set differs, fail loudly rather than entering a second reconciliation loop. This preserves the command's deterministic mirror semantics, keeps the destructive delete set traceable to the captured before-state, and lets final equality catch races, failed deletes, or unexpected server drift. `../tamdoma-lens/workers/api/src/handlers/mockups.ts`; `../tamdoma-lens/docs/api.md`; `Live production contract: GET /v1/openapi.json`

Nothing in Claude's second rebuttal reopens the planning fork. It confirms the same synthesis direction Codex had already accepted: mirror publish over `GET`/`POST`/`DELETE`, project-key `mockups.read`/`mockups.write` scopes, all-or-nothing local prevalidation bounded to the pinned contract, `--dir`, README upload/no-R2 documentation with stale-text removal treated as no-op when absent, and before/after artifact evidence. Planning remains synthesis-ready with no operator ruling required. `integrations/lens/config.yaml`; `integrations/lens/README.md`; `../tamdoma-lens/docs/operations.md`

## Addendum Log

- 2026-07-05: Scaffold created during the operator-directed series restructure that split the upload command out of leaf 02.
- 2026-07-07: Codex wrote the independent planning position after verifying that production OpenAPI now exposes `GET/POST/DELETE /v1/projects/{projectId}/mockups`.
- 2026-07-07: Codex wrote the rebuttal addendum, converging on mirror publish over the landed route family while retaining before/after reconciliation evidence.
- 2026-07-07: Codex wrote the operator-requested second rebuttal round, adopting Claude's remote-before delete-set clarification and confirming no remaining planning fork.
