# Planning Brief

Parent seed: `issues/open/wire-lens-review.md`
Series: `issues/open/wire-lens-review/`
Phase: `04-upload-integration`
Issue root: `issues/open/wire-lens-review/04-upload-integration/06s-lens-upload-command/`

## User Intent Snapshot

Add the `upload` command to the integrations/lens runner: push a local folder of variant/gallery HTML to the project's `/<client_slug>/` mockup folder through the tamdoma-lens `/v1` upload route.

- Requested change: a guarded `bun run integration lens upload` command consuming the landed Lens mockups route family, plus live verification of leaf 04's publish lane over it.
- Outcome sought: the full publish path — provision, publish, review link — works end to end against production Lens with real uploaded files, and a republish never serves stale files from a prior round.
- Why this matters now: this is the last segment of the wire-lens-review flow; every other leaf in the series is at D-merge.
- Constraints and exclusions: no R2 credentials in the framework `.env`; upload only via the `/v1` route; the route contract is authored in the tamdoma-lens repo and is now merged and deployed.
- Decision trigger: fired. The Lens-side upload route reached D-merge and is deployed to production — `GET /v1/openapi.json` fetched 2026-07-07 serves `GET`, `POST`, and `DELETE /v1/projects/{projectId}/mockups`.

## Observed Symptom

Until the Lens-side route landed, no runner command could put mockup files into a project's `/<client_slug>/` folder; the Mockups Worker (`tamdoma-lens/workers/mockups`) serves partner mockup folders from R2 but the framework had no authenticated write path. The route now exists in production, but the runner still has no `upload` command, and the `dev-lens-connector` publish subroutine halts at `UPLOAD_COMMAND_UNAVAILABLE` until one is registered in `integrations/lens/config.yaml`.

## Expected Behavior

`upload` mirrors a local folder to the project's mockup root, guarded by `--confirmed-by-user true`, with a machine-readable artifact recording uploaded paths with byte counts, deleted stale paths, and remote-before/remote-after evidence. After it lands, leaf 04's publish subroutine is live-verified over it (first-round variants + gallery, loop-round canon republish) with no stale residue from prior rounds.

## Scope Of The Leaf

- `integrations/lens/commands/upload.ts` (new command module).
- `integrations/lens/shared.ts`: one new multipart-aware request helper plus pure local-folder enumeration/validation helpers.
- `integrations/lens/config.yaml`: `upload` in `commands`; `mockups.read` and `mockups.write` added to `auth.required_scopes`.
- `integrations/lens/index.ts`: command registration and `writeCommands` append.
- `integrations/lens/README.md`: upload command row, scope rows, and a mirror-semantics paragraph.
- `integrations/tests/lens.test.ts` extensions.
- Live verification of the leaf 04 publish lane over the real route.

## Non-Goals

- No Lens-side implementation — the route, its auth, and its semantics are tamdoma-lens work, already merged.
- No R2 credential handling of any kind.
- No changes to the four ensure commands shipped by leaf 02.
- No deletion or diffing logic beyond the route's own list/delete surface — the mirror prune composes `GET` and `DELETE ?path=` exactly as the landed contract designed them; no manifest formats, no server-side semantics invented client-side.
- No `_lens-review/` writes from the upload command — durable review state belongs to `dev-lens-connector`; `.temp/integrations/lens/` is the integration artifact surface.

## Deliverables

- The `upload` command module, registered and guarded, implementing mirror publish (upload full local set, prune remote-only paths, verify exact final-set equality).
- Shared multipart transport helper and pure validation helpers in `integrations/lens/shared.ts`.
- README and test updates.
- A recorded live end-to-end publish verification (leaf 04 publish → files served by the Mockups Worker → review link opens over them).

## Inputs Reviewed

- Leaf 02 planning synthesis (`01-foundations/02p-lens-runner-commands/planning/plan.md`) — the inherited upload rulings: command name `upload`, write-guard parity, unscoped artifact, stale-file-prevention as the acceptance bar, project-key exchange when the route accepts it.
- Sibling repo `tamdoma-lens` current `main` (merge commits `9e839fc`, `0fbcea3`, `33cab82`) and the live production openapi (fetched 2026-07-07): the mockups route family is deployed.
- Both consultant independent positions plus both rebuttal addendums, including the operator-requested second rebuttal round (`planning/claude.md`, `planning/codex.md`).

## Findings

The landed contract, pinned from `tamdoma-lens` `main` and the production openapi (implementation pre-work must re-fetch and diff before coding):

- **POST `/v1/projects/{projectId}/mockups`** — multipart/form-data; each form field name is the relative mockup path, each value the file. Server validates paths (no traversal, no encoded separators, no backslashes, allowlisted extension only) and writes to the Mockups bucket under the server-derived `partner_id/client_slug/` prefix, overwriting existing keys. Limits: 10 MiB per file, 200 files and 50 MiB per batch, 60/min rate limit shared with DELETE. Returns `201 { "written": [...] }`.
- **GET** (same route) — `200 { "files": [{ "path": "..." }] }`, all published paths relative to the project's mockup root, sorted.
- **DELETE `?path=`** — deletes one relative path; missing file is `404 MOCKUP_NOT_FOUND`.
- **Tenancy** — the caller never supplies partner or slug; both derive from the project row after `assertProjectAccess`. A project without a `client_slug` is `409 MOCKUP_SLUG_REQUIRED`. The `/<client_slug>/` scoping is enforced server-side by construction.
- **Auth** — scopes `mockups.read` (GET) and `mockups.write` (POST/DELETE) sit inside the project-key scope ceiling (`tamdoma-lens/workers/api/src/scopes.ts`), so the leaf 02 ruling resolves to the runner-managed project-key exchange.
- **Allowed extensions** — `.html .css .js .mjs .json .svg .png .jpg .jpeg .webp .gif .ico .woff .woff2 .ttf` (`tamdoma-lens/packages/shared/src/mockupPath.ts`).
- **Errors** — `{ "error": { "code", "message" } }` envelopes (`UPLOAD_TOO_LARGE`, `VALIDATION`, `MOCKUP_SLUG_REQUIRED`, `MOCKUP_NOT_FOUND`), already parsed into typed `LensHttpError` by the envelope reader in `integrations/lens/shared.ts`.

Consequences established by both consultants and confirmed at synthesis:

- The route landed additive-only POST with list/delete primitives — no server-side folder replacement. List+delete shipped alongside POST as the designed replacement mechanism, so a client-orchestrated mirror prune over that surface satisfies the stale-file acceptance bar without an operator scope reduction. The prior non-goal wording ("no client-side diffing or deletion logic to compensate for missing route semantics") is superseded by the reworded non-goal above: the semantics are not missing, and composing the route's own methods is not compensation.
- Mirror semantics match the only in-framework caller: `dev-lens-connector` `connectors/publish` composes each round's complete intended serving set (gallery + variants round 1; gallery + refined canon on loop rounds) before invoking the command, so mirroring is correct and idempotent.
- The `dev-lens-connector` fixture gate (`verify-connector-fixtures.ts`) only checks that `upload` appears in `integrations/lens/config.yaml`; behavior tests must prove the reconciliation actually runs.
- Every existing lens request helper hardcodes JSON bodies; multipart needs fetch to set its own boundary header, so one new transport helper in `shared.ts` is justified by absence of a covering primitive.

## Recommended Direction

Implement `upload` as a **mirror publish** of one local folder to the project's mockup root, as a thin adapter over the pinned contract, with reconciliation evidence:

1. Command surface: `bun run integration lens upload --dir <folder> --confirmed-by-user true`. Single flat token, registered in `writeCommands` so `assertWriteGuard` refuses unguarded dispatch.
2. Auth: runner-managed project-key exchange; `mockups.read` and `mockups.write` added to `auth.required_scopes` in `integrations/lens/config.yaml`. Not credential-tolerant; project id from `LENS_PROJECT_ID_PROD`. If the production project key cannot receive the new scopes, stop and surface the mismatch explicitly — no partner-auth or R2 fallback.
3. Local enumeration and pre-validation, all-or-nothing before any network call: walk `--dir` recursively into normalized POSIX-style relative paths with byte counts; reject an empty local set (a mirror of an empty folder is a full remote wipe, not this leaf's behavior); fail loudly listing every file violating the pinned contract — unsupported extension, empty file, > 10 MiB, invalid path. The limits and allowlist are pinned from the pre-work openapi diff, not hardcoded from today's reading; the server stays the authority when they disagree at runtime.
4. Reconciliation order: `GET` remote-before → `POST` in batches respecting 200-file/50 MiB limits (sequential; union the `written` arrays) → `DELETE` each path present in remote-before but absent locally → `GET` remote-after → fail unless remote-after exactly equals the local relative-path set. The prune never runs after a failed upload; a prune or verification failure fails the command loudly with method, path, status, and response body — no success report while stale paths remain.
5. Transport: one multipart request helper in `integrations/lens/shared.ts` beside the JSON helpers, reusing the private error-envelope reader and `LensHttpError`.
6. Artifact: `writeLensCommandArtifact(ctx.artifactDir, 'upload', payload)` landing at `.temp/integrations/lens/<project-id>/upload.latest.json`. Payload: `ok`, `action: 'upload'`, `projectId`, `sourceDir`, `written: [{ path, bytes }]`, `deleted: [path]`, `remoteBefore: [path]`, `remoteAfter: [path]`, `batches`, `totalBytes`. No credential material.
7. Docs: README command row, scope rows, and a paragraph documenting mirror semantics — callers must pass the complete intended serving set. The brief's earlier README correction target ("R2 write tokens are issued outside Lens") is absent from the live README; the item is superseded by additive documentation of the no-R2-caller contract.
8. Publish lane: `connectors/publish` remains the round orchestrator (gallery generation, review link, `_lens-review/round-NNN/publish.json`); it dispatches the command with the `--dir` spelling and its `UPLOAD_COMMAND_UNAVAILABLE` halt retires once the command registers.

## Decision

Settled — no open forks. Both consultants converged across the rebuttal rounds:

- Mirror publish over the route's own GET/POST/DELETE surface, with the reworded non-goal above (both positions; Codex's independent framing "reconciliation command", Claude's "mirror publish" — same design).
- Runner-managed project-key exchange with the two mockups scopes in `required_scopes`, verified against existing commands live (Claude's ceiling evidence; Codex's live-verification caveat retained).
- Remote-before capture, post-prune verification `GET` with exact set equality, and before/after artifact evidence (Codex; adopted by Claude).
- Local all-or-nothing pre-validation including the empty-set guard, pinned from the pre-work openapi diff with the server as runtime authority (Claude's atomicity argument, narrowed per Codex's drift concern; empty-set guard from Codex).
- Delete set computed from the remote-before list; the final equality check subsumes any drift — inequality after prune is a loud failure, no second reconciliation pass (pinned in the second rebuttal round).
- Flag spelling `--dir`, matching the short single-noun convention of existing lens command flags (both rebuttals).
- Batch splitting at the 200-file/50 MiB limits ships now rather than hard-failing (both positions treat the limits as real).

Inherited leaf 02 rulings stand unchanged: command name `upload`, write-guard parity, artifact conventions, error envelopes with full request context, no plaintext credentials anywhere.

## Detailed Checklist

- [ ] Pre-work gates
  - [ ] Re-fetch `GET /v1/openapi.json` from production and diff the three `/projects/{projectId}/mockups` operations (auth scopes, limits, extension allowlist, error codes) against the contract pinned in `## Findings`; record the result in `implementation/plan.md`.
  - [ ] Verify the production project key can exchange with `mockups.read`/`mockups.write` added; if not, halt and surface the key/permission mismatch.
- [ ] Shared helpers (`integrations/lens/shared.ts`)
  - [ ] Multipart request helper beside the JSON helpers, reusing the error-envelope reader and `LensHttpError`.
  - [ ] Pure enumeration/validation helpers: recursive walk to normalized POSIX relative paths with byte counts; validation against the pinned allowlist, per-file size, and path rules; batch splitting at 200 files / 50 MiB.
- [ ] Command (`integrations/lens/commands/upload.ts`)
  - [ ] Require `--dir <folder>`; reject a missing or empty local set before any network call.
  - [ ] All-or-nothing pre-validation listing every violating file.
  - [ ] Reconciliation: GET remote-before → batched POST → DELETE remote-only paths → GET remote-after → exact set-equality check.
  - [ ] Prune skipped after any failed upload; prune/verification failure fails the command with method, path, status, response body.
  - [ ] Artifact via `writeLensCommandArtifact`: `ok`, `action`, `projectId`, `sourceDir`, `written` (path + bytes), `deleted`, `remoteBefore`, `remoteAfter`, `batches`, `totalBytes`; no secret-bearing fields.
- [ ] Registration
  - [ ] `integrations/lens/index.ts`: command map entry; `writeCommands` append; `credentialTolerantCommands`/`artifactScopedCommands` untouched.
  - [ ] `integrations/lens/config.yaml`: `upload` in `commands`; `mockups.read`, `mockups.write` in `auth.required_scopes`.
- [ ] Docs and tests
  - [ ] README: command row, scope rows, mirror-semantics paragraph (callers pass the complete serving set); record the stale-text correction as a no-op (text absent) with additive no-R2-caller documentation instead.
  - [ ] `integrations/tests/lens.test.ts`: registration; guard refusal; happy-path mirror (written + pruned + verified) with mocked fetch; multipart field-name-as-path request shape; pre-validation failures (bad extension, oversize, empty file, invalid path, empty set) making zero network calls; batch split boundary; prune-failure and equality-failure fail loudly; artifact shape including before/after evidence; plaintext-free error text.
- [ ] Verification
  - [ ] `bun test integrations/tests/lens.test.ts`, `bun run integrations:verify`, `bun run test:lens-connector`, `bun run hooks:typecheck` all green; existing lens commands byte-stable.
  - [ ] Live smoke: upload a fixture folder; files served by the Mockups Worker at the partner `mockup_host` under `/<client_slug>/`; republish with one file removed leaves no stale residue.
  - [ ] Live leaf 04 lane: `connectors/provision` → `connectors/publish` round 1 (variants + gallery) → loop-round canon republish → review link opens over the gallery; `UPLOAD_COMMAND_UNAVAILABLE` halt no longer reachable.

## Acceptance Criteria

1. `upload` pushes a fixture folder and the files are served by the Mockups Worker at the partner `mockup_host` under `/<client_slug>/`.
2. A republish leaves no stale files from the prior round visible; the command's own remote-after equality check proves it machine-checkably on every run.
3. Write refused without `--confirmed-by-user true`; artifact records written paths with byte counts, deleted paths, and remote-before/remote-after path sets.
4. Leaf 04's publish lane is live-verified over the real route.
5. README documents the command and mirror semantics; test extensions pass.

## Constraints And Exclusions

No R2 credentials in the framework `.env`; uploads only via the `/v1` route; plaintext credentials never land in artifacts or logs; prod-only single profile; boundary translation owns field-shape mapping; the upload command never writes `_lens-review/` state.

## Done Means

A partner's mockup folder can be published and republished entirely through `bun run integration lens upload`, with machine-checked proof that the served set exactly matches the local set, and the full wire-lens-review publish path is live-verified end to end.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `.claude/skills/dev-lens-connector/SKILL.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`
- `integrations/_runner.ts`
- `integrations/lens/index.ts`
- `integrations/lens/config.yaml`
- `integrations/lens/shared.ts`
- `integrations/lens/README.md`
- `integrations/tests/lens.test.ts`
- Sibling repo: `tamdoma-lens/workers/api/src/v1Routes.ts`, `tamdoma-lens/workers/api/src/handlers/mockups.ts`, `tamdoma-lens/workers/api/src/scopes.ts`, `tamdoma-lens/packages/shared/src/mockupPath.ts`, `tamdoma-lens/workers/mockups/src/index.ts`, `tamdoma-lens/docs/api.md`, `tamdoma-lens/docs/operations.md`, `tamdoma-lens/docs/architecture.md`
- Live production contract: `GET /v1/schema` → `GET /v1/openapi.json`

## Doc/Code Tensions

- Resolved 2026-07-07: the 2026-07-05 blocker ("no upload route exists in production") diverged from the live surface — production `GET /v1/openapi.json` now exposes `GET`/`POST`/`DELETE /v1/projects/{projectId}/mockups` (tamdoma-lens merge commits `9e839fc`, `0fbcea3`, `33cab82`). The blocked status and all "per landed contract" placeholders in this brief are cleared and pinned accordingly.
- Resolved 2026-07-07: the brief's README correction target ("R2 write tokens are issued outside Lens") does not exist in the live `integrations/lens/README.md`; the correction item is superseded by additive documentation of the no-R2-caller contract.
- Superseded 2026-07-07: the prior non-goal "no client-side diffing or deletion logic to compensate for missing route semantics" assumed server-side replacement semantics that the landed route intentionally does not provide; list+delete is the route's designed replacement surface, so the non-goal now reads "no deletion or diffing logic beyond the route's own list/delete surface."
- Carried: the parent seed cites companion seed `tamdoma-lens/issues/open/add-mockup-upload.md`, which never appeared in the pushed Lens repo; the work it described is nevertheless merged and deployed, so the reference is historical only.

## Addendum Log

- 2026-07-07: Planning synthesis by Claude. Merged both independent positions and both rebuttal rounds into mirror publish with reconciliation evidence; cleared the stale `Status: Blocked`; pinned the landed route contract; reworded the deletion non-goal; no open forks.
- 2026-07-07: Codex wrote the rebuttal addendum, converging on mirror publish over the landed route family while retaining before/after reconciliation evidence.
- 2026-07-07: Operator-requested second rebuttal round (Claude) confirmed full convergence and pinned the delete-set derivation detail.
- 2026-07-07: Codex independent planning pass captured that the production Lens OpenAPI now exposes the mockups route family; no decision/status rewrite was made in this addendum.
- 2026-07-05: Leaf created by operator-directed series restructure — the `upload` command was split out of leaf 02 (`lens-runner-commands`) into this trailing sequential leaf so the rest of the series can proceed while the Lens-side upload route issue is finished on the operator's home machine.
