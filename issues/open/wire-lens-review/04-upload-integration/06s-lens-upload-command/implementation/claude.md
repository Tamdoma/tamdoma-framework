# Position

The planning decision is settled with no open forks, so the implementation question is purely *how the mirror publish maps onto the runner's existing seams*. My position: `upload` is a standard non-credential-tolerant write command that rides the runner-level session exchange, composes the pinned route family through `lensProvisioningRequestJson` plus exactly one new multipart helper, and keeps every pure step (enumeration, validation, batch splitting, set diffing) as exported functions in `shared.ts` so the test matrix can hit them without fetch mocks. No new abstraction types, no new folders, no parallel transport path.

The load-bearing runner fact: for commands that are not credential-tolerant, `runIntegrationCli` performs the token exchange itself with `config.auth.required_scopes` and hands the command a ready `ctx.agentToken` (integrations/_runner.ts). That is precisely the "runner-managed project-key exchange" the planning brief settled on — `upload` needs zero auth code of its own; the entire auth change is the two scope lines in `integrations/lens/config.yaml`. The corollary (see Risks) is that the broadened scope request applies to every non-credential-tolerant command's exchange, which is why the pre-work key-ceiling verification gate is a hard gate, not a formality.

# Recommended Direction

## 1. Shared helpers (`integrations/lens/shared.ts`)

- **Multipart transport** — `lensRequestMultipart<T>(ctx, route, form: FormData): Promise<T>`, placed beside `lensProvisioningRequestJson` and mirroring it exactly: `authorization` bearer header from `ctx.agentToken`, **no** `content-type` header (fetch derives the boundary), non-ok responses routed through the existing private `readLensErrorEnvelope` into `LensHttpError` (integrations/lens/shared.ts). `LensHttpError.requestBody` gets a compact descriptor — `{ paths: [...] }`, the batch's field names — never file bytes, so the error message stays debuggable and credential/content-free. Absence-of-primitive reason: both existing request helpers hardcode `JSON.stringify` bodies and a JSON content-type, so neither can carry `FormData`.
- **Pinned contract constants** — one exported const block (`LENS_MOCKUP_EXTENSIONS`, `LENS_MOCKUP_MAX_FILE_BYTES = 10 MiB`, `LENS_MOCKUP_MAX_BATCH_FILES = 200`, `LENS_MOCKUP_MAX_BATCH_BYTES = 50 MiB`), written from the pre-work openapi re-diff, with the planning brief's ruling honored in behavior: local validation is a fast-fail courtesy and the server response stays the runtime authority when they disagree.
- **Pure helpers**, each a single-purpose exported function returning data (no I/O beyond the walk, no mutation):
  - `enumerateLocalMockupFiles(dir)` → sorted `[{ path, bytes, absPath }]` with POSIX-normalized relative paths (backslash → `/` on Windows walks).
  - `validateMockupFiles(files)` → a complete violation list (unsupported extension, empty file, over 10 MiB, path rule breach), so the command can fail all-or-nothing naming every offender in one message.
  - `splitUploadBatches(files, maxFiles, maxBytes)` → deterministic batch arrays honoring both limits.
  - `diffMockupSets(local, remote)` → `{ toDelete, missingRemotely, extraRemotely }` used for both the prune set and the final equality verdict, so the two steps cannot drift apart.

## 2. Command (`integrations/lens/commands/upload.ts`)

Follows the exact shape of the existing command modules — `IntegrationCommand`, flag extraction via `typeof ctx.args.dir === 'string'`, thrown `Error` with usage text on a missing flag, `writeLensCommandArtifact` then `return { ...result, artifact: jsonPath }` (integrations/lens/commands/ensure-mockup-host.ts, integrations/lens/commands/resolve.ts). Sequence:

1. Resolve `--dir`; `projectId` via `getLensProjectId(ctx.profile, ctx.settings, ctx.envValues)` like `resolve` does (integrations/lens/commands/resolve.ts).
2. Enumerate; reject an empty set (`upload refuses to mirror an empty folder — that would wipe the remote mockup set`); run all-or-nothing validation before any network call.
3. `GET` remote-before via `lensProvisioningRequestJson` on `lensProjectRoute(projectId, '/mockups')`.
4. Batched `POST`s, sequential, each `FormData` appending `Bun.file(absPath)` under the relative-path field name with the relative path as filename; union the `written` arrays across batches.
5. `DELETE lensProjectRoute(projectId, '/mockups') + ?path=` for each remote-before path absent locally (from `diffMockupSets`), sequential; never reached if any POST failed — a thrown `LensHttpError` already aborted the command with method, route, status, code, and body message.
6. `GET` remote-after; fail loudly unless it exactly equals the local path set, naming `missingRemotely` and `extraRemotely` in the error.
7. Artifact payload exactly as the plan pins it: `ok, action: 'upload', projectId, sourceDir, written: [{ path, bytes }], deleted, remoteBefore, remoteAfter, batches, totalBytes` — `writeLensCommandArtifact` already nests it at `.temp/integrations/lens/<project-id>/upload.latest.json` because the payload carries `projectId` (integrations/lens/shared.ts).

No try/catch anywhere in the command: every failure propagates as its typed error, which matches the loud-failure ruling and the repo's error posture.

## 3. Registration

- `integrations/lens/index.ts`: import + `upload` in the commands map, append to `writeCommands`; **not** added to `credentialTolerantCommands` (must use the runner exchange) and **not** to `artifactScopedCommands` (artifact scoping comes from the payload's `projectId`, matching the plan's artifact path).
- `integrations/lens/config.yaml`: `upload` in `commands` (the list is alphabetized; `upload` sorts last); `mockups.read` and `mockups.write` appended to `auth.required_scopes`.
- `assertWriteGuard` then enforces `--confirmed-by-user true` with zero new code (integrations/_runner.ts).

## 4. Docs and tests

- README: command row, two scope rows, and one mirror-semantics paragraph ("callers pass the complete intended serving set; anything absent locally is pruned remotely"), plus the additive no-R2-caller sentence the planning synthesis substituted for the absent stale text.
- `integrations/tests/lens.test.ts`: extend the existing patterns rather than inventing new harness — the module-level `globalThis.fetch = mock(...)`/`originalFetch` restore, the `mockLensFetch` request recorder, and the existing write-guard refusal loop that iterates command names (integrations/tests/lens.test.ts). New coverage: pure-helper unit tests (validation matrix, batch-split boundaries at 200 files/50 MiB, set diff); happy-path mirror asserting written+deleted+verified and the artifact shape including `remoteBefore`/`remoteAfter`; multipart request shape (field name = relative path, no manual content-type); every pre-validation failure asserting **zero** fetch calls; prune skipped after a failed POST; equality failure fails loudly; guard refusal via the existing loop plus `upload`.

## 5. Verification

`bun test integrations/tests/lens.test.ts`, `bun run integrations:verify`, `bun run test:lens-connector`, `bun run hooks:typecheck`; then the live smoke (fixture folder up, one-file-removed republish leaves no residue) and the live leaf 04 lane (provision → publish round 1 → loop-round canon republish → review link over the gallery; `UPLOAD_COMMAND_UNAVAILABLE` unreachable).

Execution order = the plan's checklist order: pre-work gates first (openapi re-diff recorded in `implementation/plan.md`, key-ceiling verification), then shared helpers, command, registration, docs/tests, verification. Code edits happen in the issue worktree during implement-issue; consult artifacts stay in the primary checkout.

# Risks

1. **Scope broadening is cross-command.** Adding `mockups.*` to `required_scopes` changes the exchange payload for *every* non-credential-tolerant command (`pull`, `project`, `resolve`, `upload`), because the runner requests the full config scope list on each exchange (integrations/_runner.ts). If the production project key's ceiling rejects the new scopes, previously green commands start failing at exchange time. Mitigation: the pre-work gate runs a live exchange with the new scope list *before* any code lands, and the halt path surfaces the key/permission mismatch instead of shipping.
2. **Rate limit on prune-heavy rounds.** DELETE shares the 60/min budget with POST; a republish that prunes dozens of paths can 429 mid-prune. Posture: fail loudly with the envelope error and no retry loop — the mirror is idempotent, so an operator rerun converges; a retry mechanism is complexity the acceptance bar doesn't require. Worth stating in the README paragraph.
3. **Windows path normalization.** The framework runs on Windows; `node:path` walks yield backslashed relatives that the route's validation rejects. The enumeration helper owns the POSIX normalization, and a unit test pins it, so this cannot regress silently.
4. **`written` union vs. equality check.** The server's `written` arrays are evidence, not the verdict — the remote-after GET is the only pass/fail authority, per the settled decision. The implementation must not short-circuit the final GET just because every batch returned 201.
5. **Fixture gate blind spot carried from planning.** `verify-connector-fixtures.ts` only checks config registration, so a registered-but-broken command would pass it; the behavior tests and the live lane are the real proof, and both are checklist items, not optional extras.

# Simpler Alternative

Skip batch splitting and hard-fail any local set over 200 files / 50 MiB with a "split your publish" error. It removes the batching helper and its boundary tests, and today's real caller (`connectors/publish` rounds: gallery + variants) sits far under the limits. Rejected because the planning decision explicitly pinned "batch splitting ships now rather than hard-failing," and the helper is a small pure function — the saved complexity is minor while a hard-fail turns a legitimate large publish into an operator workaround.

# Checklist

- [ ] Pre-work: re-fetch production `/v1/openapi.json`, diff the three mockups operations against the pinned contract, record the diff result in `implementation/plan.md`.
- [ ] Pre-work: live-verify the production project key exchanges cleanly with `mockups.read`/`mockups.write` added; halt on ceiling mismatch.
- [ ] `shared.ts`: `lensRequestMultipart` beside the JSON helpers, reusing `readLensErrorEnvelope` + `LensHttpError`, path-descriptor request body only.
- [ ] `shared.ts`: pinned contract constants from the re-diff.
- [ ] `shared.ts`: pure `enumerateLocalMockupFiles`, `validateMockupFiles`, `splitUploadBatches`, `diffMockupSets`.
- [ ] `commands/upload.ts`: `--dir` required; empty-set refusal; all-or-nothing validation listing every violator; GET-before → batched POST → prune → GET-after → exact equality; prune never after failed upload; artifact payload per plan.
- [ ] `index.ts`: commands map + `writeCommands` append; credential-tolerant and artifact-scoped lists untouched.
- [ ] `config.yaml`: `upload` command entry; two mockups scopes in `required_scopes`.
- [ ] README: command row, scope rows, mirror-semantics paragraph, no-R2-caller sentence.
- [ ] `lens.test.ts`: pure-helper matrix, happy-path mirror with artifact shape, multipart request shape, zero-network pre-validation failures, batch boundary, prune-skip on POST failure, equality-failure loudness, guard refusal.
- [ ] `bun test integrations/tests/lens.test.ts`, `bun run integrations:verify`, `bun run test:lens-connector`, `bun run hooks:typecheck` green; existing lens commands byte-stable.
- [ ] Live smoke: fixture upload served under `/<client_slug>/`; one-file-removed republish leaves no stale residue.
- [ ] Live leaf 04 lane end to end; `UPLOAD_COMMAND_UNAVAILABLE` halt retired.

## Rebuttal Addendum

Codex's independent implementation position and mine describe the same build: runner-managed exchange with the two scope lines as the entire auth change, `upload` in `writeCommands` only, one multipart helper beside the JSON helpers reusing the error-envelope reader, pure local enumeration/prevalidation, the settled GET-before → batched POST → before-derived prune → GET-after → exact-equality order, and the pinned artifact payload. No fork exists on any of that. Three points of substance remain.

**Adopted — the connector fixture runner edit, Codex's one genuinely new finding.** The upload-unavailable halt case feeds the *live* `integrations/lens/config.yaml` into `uploadGate` and asserts the halt fires (.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts). I verified this against the script: the moment `upload` registers in config, that assertion breaks. One mechanism correction to Codex's framing: the case does not "pass" vacuously — `expectHalt` fails loudly with "expected halt UPLOAD_COMMAND_UNAVAILABLE but the gate passed", so `test:lens-connector` goes red on registration rather than silently green (.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts). The direction of failure doesn't change the fix, which Codex has exactly right: point the negative case at an inline config without `upload` (the positive case on the next line already uses the inline pattern `uploadGate('commands:\n  - upload\n')`), and assert the live config now passes the availability gate. My independent checklist would have hit this as a red verify run mid-implementation; Codex's plan lands it as a planned edit. I adopt the checklist item verbatim. One consequence to record at synthesis: this adds `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` to the leaf's touched surfaces, which the planning brief's `## Scope Of The Leaf` does not list — the implementation plan should name it explicitly so the diff isn't read as scope creep.

**Held — the key-ceiling check is a pre-work gate, not just runtime failure handling.** Codex's risk list has the right posture for a scope-denied exchange at runtime (fail with the exchange context, no partner-auth or R2 fallback), but its checklist carries only the openapi re-fetch and omits the planning checklist's second pre-work gate: live-verify that the production project key exchanges cleanly with `mockups.read`/`mockups.write` *before* any code lands (planning/plan.md). This matters because the scope broadening is cross-command — the runner requests the full `required_scopes` list on every non-credential-tolerant exchange, so a ceiling rejection breaks `pull`, `project`, and `resolve` at the same moment it breaks `upload` (integrations/_runner.ts). Discovering that mid-implementation turns a two-line config change into a rollback; discovering it pre-work is a halt with a clean report. The synthesis should keep both pre-work gates as ordered checklist items.

**Held — the small structural extras that make the verification claims testable.** Codex's position is silent on (not opposed to) three details I keep: a single `diffMockupSets` helper feeding both the prune set and the final equality verdict so the two cannot drift; a compact paths-only `requestBody` descriptor on the multipart `LensHttpError` so batch failures stay debuggable without file bytes in error text; and a pinned Windows→POSIX normalization unit test, since this framework runs on Windows and backslashed relatives fail the route's path rules. I also adopt Codex's fuller prevalidation rule list (no encoded separators, no backslashes, no trailing slash, no `..` segment) into the validation matrix — it matches the Lens-side `mockupPath` rules the planning brief pins.

Bottom line: adopt the fixture-runner edit and the enriched path-rule matrix from Codex; hold the pre-work key-ceiling gate, the shared diff helper, the multipart error descriptor, and the Windows normalization test from my position. Nothing here needs an operator ruling.

## Addendum Log

- 2026-07-07: Claude implementation rebuttal — adopted Codex's connector-fixture-runner edit (verified live; corrected the failure mechanism: expectHalt goes red, not vacuous-green) and its fuller path-rule matrix; held the pre-work key-ceiling gate missing from Codex's checklist, plus the shared diff helper, multipart error descriptor, and Windows normalization test.
- 2026-07-07: Claude independent implementation position — mirror publish mapped onto the runner's existing seams: runner-level exchange (config scopes only), one multipart helper beside the JSON helpers, pure enumeration/validation/batch/diff helpers in `shared.ts`, command module matching the existing shape, cross-command scope-broadening flagged as the top risk.
- 2026-07-05: Scaffold created during the operator-directed series restructure that split the upload command out of leaf 02.
