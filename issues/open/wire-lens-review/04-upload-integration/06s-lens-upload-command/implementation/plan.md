# Implementation Plan

Parent seed: `issues/open/wire-lens-review.md`
Series: `issues/open/wire-lens-review/`
Phase: `04-upload-integration`
Issue root: `issues/open/wire-lens-review/04-upload-integration/06s-lens-upload-command/`

## Inherited Intent Snapshot

- Requested change: guarded `bun run integration lens upload --dir <folder> --confirmed-by-user true` command over the Lens `/v1` mockups route family.
- Execution outcome sought: the full publish path (provision → publish → review link) live-verified end to end, with machine-checked proof that a republish serves no stale files.
- Why this implementation matters now: last blocked segment of wire-lens-review; every other leaf is at D-merge.
- Constraints and exclusions: no R2 credentials in the framework `.env`; uploads only via the `/v1` route; plaintext credentials never land in artifacts or logs; prod-only single profile; no Lens-side implementation; the upload command never writes `_lens-review/` state; no partner-auth or R2 fallback if the project key cannot receive the new scopes.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: planning approved, the Lens-side route deployed, and this synthesis approved to `I-ready`.

## Implementation Scope

- `integrations/lens/shared.ts` — one multipart request helper plus pure enumeration/validation/batch/diff helpers and pinned contract constants.
- `integrations/lens/commands/upload.ts` — new command module (mirror publish).
- `integrations/lens/index.ts` — command registration; `writeCommands` append.
- `integrations/lens/config.yaml` — `upload` command entry; `mockups.read` and `mockups.write` in `auth.required_scopes`.
- `integrations/lens/README.md` — command row, scope rows, mirror-semantics paragraph, no-R2-caller sentence.
- `integrations/tests/lens.test.ts` — test extensions per the matrix below.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — the `upload-unavailable` fixture case must stop reading the live config (see Doc/Code Tensions; this surface was not listed in the planning brief's `## Scope Of The Leaf` and is named here so the diff is not read as scope creep).
- Live verification of the leaf 04 publish lane.

## Non-Goals

- No Lens-side changes; the route contract is authored and deployed in tamdoma-lens.
- No R2 credential handling of any kind.
- No changes to the four ensure commands shipped by leaf 02.
- No deletion or diffing logic beyond the route's own list/delete surface.
- No retry mechanism for rate-limit or transient failures — the mirror is idempotent; a rerun converges.
- No generic HTTP client abstraction: the multipart helper stays purpose-sized for the POST batch body and shares only the existing error-envelope machinery.
- No `_lens-review/` writes; `.temp/integrations/lens/` is the integration artifact surface.

## Deliverables

- The `upload` command, registered and write-guarded, implementing mirror publish with reconciliation evidence.
- `lensRequestMultipart` transport helper plus pure exported helpers (`enumerateLocalMockupFiles`, `validateMockupFiles`, `splitUploadBatches`, `diffMockupSets`) and pinned contract constants in `shared.ts`.
- Updated fixture runner (inline no-upload config for the negative case; live config asserted available).
- README and test updates.
- Recorded live end-to-end publish verification.

## Complexity Posture

Lowest-net-complexity mapping onto existing seams: the runner-level session exchange supplies auth (`ctx.agentToken`) with zero new auth code — the entire auth change is two scope lines in `config.yaml` (`integrations/_runner.ts:151-165`). The command module follows the existing `IntegrationCommand` shape, artifact writing reuses `writeLensCommandArtifact` (payload `projectId` yields `.temp/integrations/lens/<project-id>/upload.latest.json`), and the write guard is the existing `assertWriteGuard`. The single new primitive is the multipart helper, justified because both existing request helpers hardcode JSON bodies and a JSON content-type (`integrations/lens/shared.ts`).

## Risks

1. **Cross-command scope broadening (top risk).** The runner requests the full `config.auth.required_scopes` list on every non-credential-tolerant exchange, so adding `mockups.*` changes the exchange for `pull`, `project`, and `resolve` at the same moment it enables `upload` (`integrations/_runner.ts:151-165`). A ceiling rejection would break previously green commands. Mitigation: pre-work gate 2 runs a live exchange with the new scope list before any code lands; on rejection, halt and surface the key/permission mismatch — no partner-auth or R2 fallback.
2. **Prune deletes are live destructive operations.** A direct caller passing a partial folder would delete the gallery and prior variants. Mitigations: write guard, empty-set refusal, README mirror-semantics documentation; the only in-framework caller (`connectors/publish`) composes the complete round set.
3. **Rate limit (60/min shared POST+DELETE) on prune-heavy rounds.** Posture: fail loudly with the envelope error, no retry loop; rerun converges. Stated in the README paragraph.
4. **Windows path normalization.** The framework runs on Windows; `node:path` walks yield backslashed relatives the route rejects. `enumerateLocalMockupFiles` owns POSIX normalization and a unit test pins it.
5. **`written` union is evidence, not verdict.** The remote-after GET with exact set equality is the only pass/fail authority; the implementation must not short-circuit it because every batch returned 201.
6. **Fixture gate blind spot.** `verify-connector-fixtures.ts` only checks config registration; a registered-but-broken command passes it. The behavior tests and the live lane are the real proof and are mandatory checklist items.

## Ordered Execution Structure

All code edits happen in the issue worktree during implement-issue; consult artifacts stay in the primary checkout.

1. **Pre-work gates (both must pass before any code lands)**
   - [x] Re-fetch production `GET /v1/openapi.json`; diff the three `/projects/{projectId}/mockups` operations (auth scopes, limits, extension allowlist, error codes) against the contract pinned in `planning/plan.md` `## Findings`; record the diff result in this file's Addendum Log.
   - [x] Live-verify the production project key exchanges cleanly with `mockups.read`/`mockups.write` added to the scope list; on ceiling mismatch, halt and surface the key/permission report — do not proceed to implementation.
2. **Shared helpers (`integrations/lens/shared.ts`)**
   - [x] `lensRequestMultipart<T>(ctx, route, form: FormData)` beside `lensProvisioningRequestJson`: bearer header from `ctx.agentToken`, no manual `content-type` (fetch owns the multipart boundary), non-ok responses routed through the existing private `readLensErrorEnvelope` into `LensHttpError`. `LensHttpError.requestBody` carries a compact paths-only descriptor (`{ paths: [...] }`, the batch's field names) — never file bytes.
   - [x] Pinned contract constants from the pre-work re-diff: `LENS_MOCKUP_EXTENSIONS`, `LENS_MOCKUP_MAX_FILE_BYTES` (10 MiB), `LENS_MOCKUP_MAX_BATCH_FILES` (200), `LENS_MOCKUP_MAX_BATCH_BYTES` (50 MiB). Local validation is a fast-fail courtesy; the server response stays the runtime authority when they disagree.
   - [x] Pure exported helpers (data in, data out, no mutation):
     - `enumerateLocalMockupFiles(dir)` → sorted `[{ path, bytes, absPath }]`, POSIX-normalized relative paths (backslash → `/`).
     - `validateMockupFiles(files)` → complete violation list covering: unsupported extension, empty file, over 10 MiB, and the full path-rule matrix — no `..` segment, no encoded separators, no backslashes, no trailing slash.
     - `splitUploadBatches(files, maxFiles, maxBytes)` → deterministic batch arrays honoring both limits.
     - `diffMockupSets(local, remote)` → `{ toDelete, missingRemotely, extraRemotely }`, feeding both the prune set and the final equality verdict so the two cannot drift.
3. **Command (`integrations/lens/commands/upload.ts`)**
   - [x] Existing command-module shape: `IntegrationCommand`, `typeof ctx.args.dir === 'string'` flag extraction, thrown `Error` with usage text on a missing flag, `writeLensCommandArtifact` then `return { ...result, artifact: jsonPath }`.
   - [x] Sequence: resolve `--dir` and `projectId` via `getLensProjectId` → enumerate → refuse an empty set (a mirror of an empty folder is a full remote wipe) → all-or-nothing validation naming every violator before any network call → `GET` remote-before via `lensProvisioningRequestJson` on `lensProjectRoute(projectId, '/mockups')` → sequential batched `POST`s (`FormData` appending `Bun.file(absPath)` under the relative-path field name; union the `written` arrays) → sequential `DELETE ?path=` for each `toDelete` path from `diffMockupSets(local, remoteBefore)` → `GET` remote-after → fail loudly unless remote-after exactly equals the local path set, naming `missingRemotely` and `extraRemotely`.
   - [x] Prune never runs after a failed upload; every failure propagates as its typed error with method, route, status, code, and body — no try/catch in the command.
   - [x] Artifact payload: `ok`, `action: 'upload'`, `projectId`, `sourceDir`, `written: [{ path, bytes }]`, `deleted`, `remoteBefore`, `remoteAfter`, `batches`, `totalBytes`; no secret-bearing fields.
4. **Registration**
   - [x] `integrations/lens/index.ts`: import + commands-map entry; append to `writeCommands`; `credentialTolerantCommands` and `artifactScopedCommands` untouched.
   - [x] `integrations/lens/config.yaml`: `upload` in the alphabetized `commands` list; `mockups.read` and `mockups.write` appended to `auth.required_scopes`.
5. **Fixture runner (`.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`)**
   - [x] Point the `upload-unavailable` case at an inline config without `upload` (the adjacent positive case already uses the inline pattern) instead of the live `integrations/lens/config.yaml`; without this edit, `expectHalt` fails loudly ("expected halt UPLOAD_COMMAND_UNAVAILABLE but the gate passed") the moment `upload` registers, turning `test:lens-connector` red.
   - [x] Assert the live config now passes the availability gate.
6. **Docs**
   - [x] README: command row, two scope rows, mirror-semantics paragraph ("callers pass the complete intended serving set; anything absent locally is pruned remotely"; note the no-retry rate-limit posture), plus the additive no-R2-caller sentence (the stale-text correction is a recorded no-op — the text is absent from the live README).
7. **Tests (`integrations/tests/lens.test.ts`)** — extend the existing harness (module-level `globalThis.fetch = mock(...)` with `originalFetch` restore, the `mockLensFetch` recorder, the write-guard refusal loop):
   - [x] Pure-helper units: validation matrix (extension, empty file, oversize, all four path rules), Windows backslash → POSIX normalization, batch-split boundaries at 200 files / 50 MiB, set-diff cases.
   - [x] Registration; guard refusal via the existing loop plus `upload`.
   - [x] Happy-path mirror: written + deleted + verified, artifact shape including `remoteBefore`/`remoteAfter`.
   - [x] Multipart request shape: field name = relative path, no manually set `content-type`.
   - [x] Every pre-validation failure (bad extension, oversize, empty file, invalid path, empty set) makes zero fetch calls.
   - [x] Prune skipped after a failed POST; equality failure fails loudly; error text plaintext-free and file-byte-free.

## Regression Checklist

- [x] `bun test integrations/tests/lens.test.ts` green.
- [x] `bun run integrations:verify` green.
- [x] `bun run test:lens-connector` green (with the fixture-runner edit landed).
- [x] `bun run hooks:typecheck` clean.
- [x] Existing lens commands byte-stable except the intended `index.ts`/`config.yaml` registration lines.
- [x] `pull`, `project`, and `resolve` still exchange and run green after the scope broadening (cross-command regression from risk 1).

## Rollout Notes

- The scope broadening lands with the command in one change; pre-work gate 2 is the rollback-avoidance mechanism — a ceiling rejection is discovered as a pre-work halt, not a mid-implementation rollback.
- Live smoke after merge to the worktree lane: upload a fixture folder; files served by the Mockups Worker at the partner `mockup_host` under `/<client_slug>/`; republish with one file removed leaves no stale residue.
- Live leaf 04 lane: `connectors/provision` → `connectors/publish` round 1 (variants + gallery) → loop-round canon republish → review link opens over the gallery; the `UPLOAD_COMMAND_UNAVAILABLE` halt is retired.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-07
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5, Claude Code)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: All contract items verified against the worktree diff (8 files, +595); all four verification lanes independently re-run green (50/50 lens tests, integrations:verify ok, 22/22 connector fixtures, hooks:typecheck clean). Operator flagged missing live upload verification evidence (C-fix); the live smoke then ran against production and passed — see the checked fix item. Only the served-at-`mockup_host` check and the leaf 04 publish lane remain, gated on operator infrastructure (`ensure-mockup-host`, `/admin-activate-partner`), not on this leaf's code.

#### Fix Checklist

- [x] Live upload verification evidence (operator C-fix, 2026-07-07): produce a real production run of the mirror publish.
  - [x] Run 1: three-file fixture (`index.html`, `assets/style.css`, `extra.css`) mirrored to project `012e1556-e25e-45c8-8630-233b30214988` — one batch, 86 bytes, `remoteAfter` exactly equals the local set, artifact written with before/after evidence.
  - [x] Run 2: `extra.css` removed locally, republished — prune deleted exactly `extra.css`, `remoteAfter` equals the two-file local set, no stale residue.
  - [x] Live cross-command regression after scope broadening: `lens project` and `lens pull` ran green through the runner-managed five-scope exchange; `resolve` shares that identical exchange path and was not dispatch-run because the verification project has zero annotations to resolve.
  - [x] Served-at-`mockup_host` spot check (2026-07-08): operator provisioned `mockups.flexadur.eu` through the newly deployed Lens mockup-hostname lifecycle (Cloudflare for SaaS; refresh promotion advanced `partners.mockup_host`); fixture served live over that host with serve-time widget injection (`https://lens.tamdoma.ai/widget.js` in head), folder root falling back to `index.html`, and correct content types; republish minus `extra.css` returned 404 at the serving layer (cache-busted) while remaining files stayed 200 — no stale residue. Test then fully torn down: remote mockup set wiped to `files: []` (serving 404), `.temp` artifacts and fixture/driver deleted.

## Done Means

A partner's mockup folder can be published and republished entirely through `bun run integration lens upload`, with machine-checked proof (remote-after set equality plus before/after artifact evidence) that the served set exactly matches the local set, and the full wire-lens-review publish path is live-verified end to end.

## Grounding Anchors

- `integrations/_runner.ts`
- `integrations/lens/shared.ts`
- `integrations/lens/index.ts`
- `integrations/lens/config.yaml`
- `integrations/lens/commands/resolve.ts`
- `integrations/lens/commands/ensure-mockup-host.ts`
- `integrations/lens/README.md`
- `integrations/tests/lens.test.ts`
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

## Doc/Code Tensions

- The planning brief's `## Scope Of The Leaf` does not list `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`, but its `upload-unavailable` case reads the live `integrations/lens/config.yaml` (line 285), so registering `upload` breaks that assertion. This plan adds the file to the implementation scope explicitly; the failure mechanism is a loud `expectHalt` red, not a vacuous pass.
- 2026-07-08 (discovered during the live serving verification, outside this leaf's code): the Lens mockup-hostname lifecycle (`/v1/partner/mockup-hostname` GET/PUT/DELETE + `/refresh`, Cloudflare for SaaS) deployed to production mid-review, and `PATCH /v1/partner` no longer accepts `mockup_host` (live openapi PATCH schema now lists only `default_notify_emails`, `logo`, `name`, `primary_color`; only refresh promotion writes the host). The framework's `ensure-mockup-host` write path (from the merged `partner-activation` leaf) is therefore broken against current production — its set-when-null PATCH would fail 400 VALIDATION; the already-set read/no-op path still works. Needs a follow-up issue against `integrations/lens` (retire or repoint `ensure-mockup-host`, and update the `ensure-domain` prerequisite text); not a defect of the `upload` command, which touches no partner routes.
- None otherwise observed during the implementation grounding passes; the runner exchange, helper shapes, artifact nesting, and fixture-runner behavior all matched the consultants' cited contracts.

## Addendum Log

- 2026-07-08: Live serving verification passed and test torn down (Claude, check-issue; checker LLM Claude Fable 5 / claude-fable-5). Operator deployed the Lens mockup-hostname lifecycle and provisioned `mockups.flexadur.eu` (Cloudflare for SaaS; delegation moved to Cloudflare mid-test — interim 522s were the customer-zone CNAME shadowing the SaaS route until routing settled). Evidence: fixture mirrored via `upload`, served at `https://mockups.flexadur.eu/lens-upload-verification/` with serve-time widget injection and `index.html` folder fallback; republish minus one file → 404 at the serving layer, no residue; remote set then wiped to `files: []` and all local test artifacts deleted. `mockup_host` left as `mockups.flexadur.eu` (operator's live value, now SaaS-managed). New Doc/Code Tension recorded: production `PATCH /v1/partner` no longer accepts `mockup_host`, so `ensure-mockup-host`'s write path needs a follow-up issue. This completes every live item within this leaf's reach; the leaf 04 publish lane (provision → publish → review link via `dev-lens-connector`) remains a separate exercise.
- 2026-07-07: Live upload smoke passed against production (Claude, check-issue; checker LLM Claude Fable 5 / claude-fable-5). Operator transitioned the leaf to C-fix (commit `0ece73b1`, "review found missing live upload verification evidence") and requested a real test. Executed via a temporary driver calling the worktree `runIntegrationCli` with `cwd` = worktree (worktree code) from the control root (sanctioned `.env` auto-load): run 1 mirrored a three-file fixture to project `012e1556-e25e-45c8-8630-233b30214988` (one batch, 86 bytes, `remoteAfter` = local set exactly, artifact with before/after evidence); run 2 removed `extra.css` and republished — prune deleted exactly `extra.css`, no residue, final set `assets/style.css` + `index.html`. Cross-command regression: `lens project` and `lens pull` ran green live through the broadened five-scope runner exchange (`resolve` shares that exchange path; zero annotations exist to dispatch it against), so the regression-checklist item is now checked. Remaining live gap is unchanged and outside this leaf's code: serving at `mockup_host` and the leaf 04 lane await `ensure-mockup-host` and `/admin-activate-partner`. Transitioned C-fix -> C-ready.
- 2026-07-07: Contract review clean (Claude, check-issue; checker LLM Claude Fable 5 / claude-fable-5). Fresh phase derivation via `lifecycle.ts phase series` returned C-ready. Full worktree diff inspected against the ordered execution structure: shared multipart helper with paths-only error descriptor, pinned constants, four pure helpers, mirror-sequence command with no try/catch, registration in `index.ts`/`config.yaml` (credential-tolerant and artifact-scoped lists untouched), fixture-runner three-case rewrite, README publishing section, reference-index row, and the full test matrix. All four verification lanes independently re-run green in the worktree. Verdict: merge-ready, awaiting operator approval; phase held at C-ready. Reconciled plan.md drift: the worktree copy was stale behind the control-root copy (implementation-pass edits); synced worktree from control root before writing this review, then mirrored the reviewed plan back so both checkouts match. Residual risk unchanged: the three live lanes stay unchecked pending operator infrastructure.
- 2026-07-07: Implementation completed with QA pass (Claude, implement-issue). All code landed in the `lens-upload-command` worktree; 50/50 lens tests, `integrations:verify`, 22/22 connector fixtures, and `hooks:typecheck` green; QA reviewer confirmed contract compliance with zero fixes needed. Two recorded deviations: the upload guard-refusal test is a dedicated test rather than an append to the four-ensure-commands loop (behaviorally identical assertion through `runIntegrationCli`), and `.claude/docs/reference-index.md` gained a row for `integrations/lens/commands/upload.ts` per the reference-index bookkeeping convention. Still open: the live cross-command regression run, the live upload smoke, and the leaf 04 publish lane — pending operator infrastructure (partner `mockup_host` is null; `.spec/shared/infrastructure/partner.yaml` absent, so `/admin-activate-partner` and `ensure-mockup-host` must run first).
- 2026-07-07: Pre-work gates passed (Claude, implement-issue). Gate 1: production `GET /v1/openapi.json` re-fetched; the three `/projects/{projectId}/mockups` operations match the pinned contract exactly — multipart field-name-as-relative-path POST returning `201 { written }`, GET returning `{ files: [{ path }] }` sorted, DELETE `?path=` returning `{ ok, path }` with `404 MOCKUP_NOT_FOUND`; limits 10 MB/file, 200 files and 50 MB/batch, shared 60/min `mockups` rate bucket; scopes `mockups.read` (GET) / `mockups.write` (POST+DELETE); error codes `VALIDATION`, `MOCKUP_SLUG_REQUIRED`, `UPLOAD_TOO_LARGE`, `MOCKUP_NOT_FOUND`. The openapi prose says "10MB/50MB" without enumerating the extension allowlist; the pinned MiB values and the `mockupPath.ts` allowlist stand, with the server as runtime authority. Gate 2: operator bootstrapped fresh credentials (partner `tamdoma`; project `Lens Upload Verification`, id `012e1556-e25e-45c8-8630-233b30214988`, slug `lens-upload-verification`); live `POST /v1/auth/token` with the broadened five-scope list returned kind `project` granting all five requested scopes, including `mockups.read` and `mockups.write`. No ceiling mismatch; implementation may proceed. Note for the live lane: partner `mockup_host` is currently null — `ensure-mockup-host` (operator-supplied host) and `/admin-activate-partner` (partner.yaml absent) are prerequisites for the leaf 04 publish-lane verification.
- 2026-07-07: Implementation synthesis by Claude. Merged both independent positions and both rebuttal addendums: converged mirror-publish build on the runner's existing seams; adopted Codex's fixture-runner edit (with the corrected loud-failure mechanism) and full path-rule matrix; retained both pre-work gates, the shared `diffMockupSets` helper, the paths-only multipart error descriptor, and the Windows normalization test; named the fixture-runner script as an explicit scope addition. No open forks.
- 2026-07-05: Scaffold created during the operator-directed series restructure that split the upload command out of leaf 02.
