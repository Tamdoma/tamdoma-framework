# Plan: upload-deploy-record

Debate off (`debate: "no"`); synthesized directly from brief and locked design. Both blocked-by leaves (`upload-kit`, `upload-form-declaration`) are merged; `kit/upload-worker.mjs`, `kit/upload-settings.json` and `file_upload_field` in forms-config-v1 2.2.0 exist at base.

## Open-for-the-plan answers

- **D1** — Stale-record halt code: `UPLOAD_DECLARATION_MISSING`, registered in `halt-codes.ts` and `deploy-error.schema.json` beside `UPLOAD_KIT_MISMATCH`. Fires on the static prep branch when `preserved.uploads` is set and no `file_upload_field` declaration is read. Context: `{ bucket_name, causes: "field_removed,forms_missing_or_stale" }`; message names the bucket and both causes verbatim ("removed" / "missing or stale").
- **D2** — forms.yaml location: `path.join(specRootForConfig(project_config_path), "workspaces", inputs.workspace, "deliverables", "development", "forms", "forms.yaml")`. `specRootForConfig` (deploy-core.ts:1358) already resolves `<root>/.spec` from the config path in fixtures and production. Missing file = no declaration. `YAMLException` on read, or a document whose `forms` key exists but is not a list, halts `INVALID_CONFIG` (a malformed declaration is a defect, not absence). Declaration = any `forms[]` entry with a non-empty-string `file_upload_field`.

## Decisions

- **D3** — `worker.uploads` shape: `{ bucket_name: string }`, optional `uploads?: { bucket_name: string }` on `ProjectDeployConfig["worker"]` (contracts.ts:88 block) and an `uploads` entry in `PROJECT_DEPLOY_OWNED_REGIONS` (contracts.ts:147) with `path: ["worker", "uploads"]`, `presence: "optional"`, `owner: "prep"`, `writers: ["prep"]`. `_schema_version` stays `4.0.0`; no deploy-handoff schema change.
- **D4** — `projectConfigFromPrep` gains a third input, `uploadsDeclared: boolean`. `worker.uploads` resolves to `preserved.uploads ?? (uploadsDeclared ? { bucket_name: `${worker_name}-uploads` } : undefined)`, spread so absent means no key — plain configs stay byte-identical to `test/fixtures/static-baseline/deploy.yaml`. A recorded `bucket_name` is never rewritten, including non-default names. Applies on the emdash branch too (preservation is unconditional; the scope halt lives in upload-scope-guards).
- **D5** — `runPrep` order: after the join dispatch and the read-only asserts (`detectAllNoindexDist`, `assertSitemapFinalizerPair`/`assertEmdashWorkerEntry`, `assertAstroBuildScript`), read forms.yaml (D2) and `readProjectDeployOwnedProjection` **before** the `dist_root` → `public/_headers` write (currently deploy-core.ts:1896-1899). The D1 halt runs at that point: static runtime only, `preserved.uploads !== undefined && !uploadsDeclared`. upload-scope-guards slots its shared scope check at this same point. "Before any write" means before project files and wrangler calls; deploy-error evidence is exempt per the brief.
- **D6** — One owned-file inventory drives copy, byte check and commit lists: `const UPLOAD_KIT_FILES = ["upload-worker.mjs", "upload-settings.json"]` and `uploadInstalledFiles(projectRoot)` returning project-root-relative paths, beside `reviewInstalledFiles` (:430). `installUploadKit(projectRoot)` copies both `kit/` files to the project root for upload sites only (recorded or declared), then byte-checks the copies, modeled on `installReviewWrapper` (:451-460) — a drifted file is overwritten, not halted on.
- **D7** — Two check helpers halt `UPLOAD_KIT_MISMATCH` with context `{ file, state }`: `assertUploadKitWorkingBytes(projectRoot)` — file missing or bytes differ → `state: "working_differs"`; `assertUploadKitHeadBytes(projectRoot)` — `git show HEAD:<file>` via `Bun.spawn` in `project_root` (same pattern as `localHeadSha` :1482): non-zero exit → `state: "uncommitted"` (covers never-committed and deleted-in-HEAD), differing bytes → `state: "head_differs"`. No new git-runner injection: tests run real git (`gitInProject`, `materializeJoinRepo`) or inject `commitExactFiles`/`pushProductionBranch` as today.
- **D8** — Check placement, all gated on `worker.uploads !== undefined && (worker.runtime ?? "static") === "static"`:
  - `runJoinPrep` — working check at top, before offers.yaml read and `persistLiveCommit`. Hub config is `join.config`.
  - `runJoinBringUp` — HEAD check at entry, after the `join_stage` guards, before `readJoinPrepEvidence`. It starts no push or build, so no working check is required; HEAD check at entry per design :1750-1821.
  - `runBringUp` (static branch) — working check then HEAD check after `assertWranglerVersion`, before `createWranglerRunner`/`wrangler deploy` (:2627). Covers "uncommitted kit file named before first local deploy" (HEAD `git show` fails).
  - `runReviewDeploy` — working check beside `assertReviewWrapperMatchesKit` (:2161), before `writeYamlAtomic(reviewOnConfig)`; HEAD check inside `expectedReviewCommit` between `commitExactFiles` and `pushProductionBranch`.
  - `turnReviewModeOff` / `persistReviewOffSource` — HEAD check between `commitExactFiles` and `pushProductionBranch` (:2792); the working check for go-live covers staging.
  - `runGoLive` — working check after the unconfirmed/dry-run early return, before `turnReviewModeOff` (:3144). Covers review-off staging, the temp-config wrangler deploy (:3173) and DNS mutation.
- **D9** — Commit lists for upload sites only: `expectedReviewCommit` files = `[WRANGLER_CONFIG_NAME, ...reviewInstalledFiles, ...uploadInstalledFiles, ...affected_files]`; `persistReviewOffSource` files = `[WRANGLER_CONFIG_NAME, ...uploadInstalledFiles]` (guarded by the same uploads predicate). Plain-site lists unchanged.
- **D10** — Schema: optional `"uploads": { type: "object", required: ["bucket_name"], properties: { bucket_name: { type: "string", minLength: 1 } }, additionalProperties: false }` under `worker` in `project-deploy.schema.json`. Not added to the emdash `allOf` required list (optional in both runtimes).
- **D11** — `UPLOAD_KIT_MISMATCH` and `UPLOAD_DECLARATION_MISSING` are appended to `HALT_CODES` (halt-codes.ts:23 region, beside `REVIEW_WRAPPER_MISMATCH`), the `error_code` enum in `deploy-error.schema.json`, and the quickref halt list.

## Read-first paths

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runPrep` :1865, `projectConfigFromPrep` :353, `readProjectDeployOwnedProjection` :288, `installReviewWrapper`/`assertReviewWrapperMatchesKit`/`reviewInstalledFiles` :430-460, `runJoinPrep` :1565, `runJoinBringUp` :1750, `runReviewDeploy`/`expectedReviewCommit` :2100-2226, `runBringUp` :2599, `turnReviewModeOff`/`persistReviewOffSource` :2759-2812, `runGoLive` :3056, `localHeadSha` :1482.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — worker type :88, `PROJECT_DEPLOY_OWNED_REGIONS` :147.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — `HALT_CODES` :3.
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — `worker` :40-110; `data/deploy-error.schema.json` — enum :9.
- `.claude/skills/dev-cf-workers-deploy/kit/{upload-worker.mjs,upload-settings.json,quickref.md}` — consumed kit files and halt list.
- `.claude/skills/_shared/schemas/forms-config.md` — forms-config-v1 2.2.0 `file_upload_field` and the canonical forms.yaml path.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — fixtures `createFixture` :820, `gitInProject` :5885, `materializeJoinRepo` :5901, `writeJoinFixture` :5976, `installJoinFetch` :6050, `installUploadSpawnStub` and `describe("uploads record and kit")` :8557+.
- `test/fixtures/static-baseline/` — golden plain-site outputs for criterion 5.

## Units and waves

Serial-solo: every unit below owns overlapping regions of `scripts/deploy-core.ts` or `test/deploy-core.test.ts` (same file → shared path), so each wave holds one unit.

- **U1 — record + schema**: `contracts.ts` (`uploads` type + owned region), `project-deploy.schema.json` (`worker.uploads`), `deploy-core.ts` `projectConfigFromPrep` + `runPrep` read reorder, forms.yaml reader. Tests: prep-records, stale-halt x2, cleared-record (committed, red at :8617-8695).
- **U2 — halts + kit inventory + prep copy**: `halt-codes.ts`, `deploy-error.schema.json`, `deploy-core.ts` `UPLOAD_KIT_FILES`/`uploadInstalledFiles`/`installUploadKit`/`assertUploadKit*`, quickref.md. Tests: prep-repair (:8687), stale-halt context.
- **U3 — phase checks + commit lists**: `deploy-core.ts` `runJoinPrep`, `runJoinBringUp`, `runBringUp`, `expectedReviewCommit`, `persistReviewOffSource`, `runGoLive`. Tests: bring-up x2, review deploy x2, go-live, review-off, join x2 (:8697-8880).

## Affected docs

- `kit/quickref.md` — halt-code list gains `UPLOAD_KIT_MISMATCH`, `UPLOAD_DECLARATION_MISSING` (one line each).
- No SKILL.md, agent doc, or other human doc change — SKILL.md invariants already describe owned-region preservation generically; the new halts live in quickref per convention.

## Criterion proofs

C1 (record + copy + preserve): test `prep records worker.uploads and copies the kit files byte-identical, then preserves the recorded bucket` (:8610). Real boundary: `runPrep` over a fixture with a declared `file_upload_field`, then a rerun against `bucket_name: custom-bucket-9`. Observes written `deploy.yaml` and project-root bytes before/after; catches dropped record, bucket rewrite, missing/incorrect copies. Command: `bun test --timeout=30000 -t "upload" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. Seconds. Rerun: any change to prep config emission or kit install. Red at plan: `expect(...).toEqual({bucket_name})` — `uploads` undefined (check-upload-tests-red-1792103332509-321015.log).

C2 (stale-record halt before any write + cleared rerun): tests `prep halts UPLOAD_DECLARATION_MISSING before any write on a stale record (field-removed|forms-absent)` (:8634) and `prep passes without worker.uploads after the stale record is cleared` (:8671). Boundary: `runPrep` with `dist_root` set and existing `public/_headers`. Observes halt code, bucket name and both causes in the message, `_headers`/`deploy.yaml` bytes unchanged, no `wrangler.jsonc` or kit files, `workers-deploy-error.json` error_code — proving no project write. Second test proves the cleared record renders byte-identical to `static-baseline/deploy.yaml`. Same command, seconds. Red at plan: halt absent (log lines :32,:42).

C3 (kit repair + phase halts): tests `prep repairs a drifted kit file` (:8687), `bring_up ... working kit file before the local deploy` (:8697), `bring_up ... uncommitted kit file before its first deploy` (:8712), `review_deploy ... working kit file before any write` (:8734), `review_deploy ... committed drift before the push` (:8748), `go_live ... working kit file before DNS mutation` (:8772), `review-off ... committed drift before the push` (:8790), `join prep ... working kit file` (:8833), `join bring_up ... committed kit drift at its entry` (:8854). Boundaries: the real `run*` entries with injected commit/push probes and real-git fixtures; each observes `UPLOAD_KIT_MISMATCH` plus the absence of the mutation it precedes (no wrangler spawn, empty events, `deletedRecordIds` empty, no evidence file). Catches missing check sites, wrong byte source, wrong ordering. Same command, seconds. Red at plan: resolved instead of rejected, or schema INVALID_CONFIG (log lines :4966-5096).

C4 (commit lists): asserted inside the review-deploy and review-off tests (:8749,:8797) — injected `commitExactFiles` records `files`, asserted to contain both kit files. Boundary: exact-file commit lists for an upload site. Catches kit files missing from the exact-file commits (drift would then be pushed undetected). Same command.

C5 (plain project byte-identical): existing tests — `describe("static parity")` prep renders `wrangler.jsonc` + `deploy.yaml` byte-identical to `test/fixtures/static-baseline/` (:5444), and `review_deploy config-only first enable` pins the injected commit list `wrangler.jsonc,lens-review-worker.mjs,review-csp-contract.ts` (:1875). Plus `uploads record and kit > prep passes without worker.uploads` which byte-compares the cleared-record output. Boundary: real `runPrep`/`runReviewDeploy` on declaration-free fixtures. Catches schema/region/render drift for non-upload sites. Same command covers them (minus `-t` filter for the full set); seconds. Baseline green: 281 pass recorded in check-deploy-core-baseline-1792103437558-436687.log.

## Proof commands

- `bun test --timeout=30000 -t "upload" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — C1-C4 new tests.
- `bun test --timeout=60000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — C5 plus regression over the whole phase suite (part of `bun run test:cf-workers-deploy`, part of `framework:verify:core`).

No new proof machinery; all proofs use the existing bun:test suite and fixtures. No env values are named in the design — `akrogon status` shows no `Missing:` lines, no credential blockers.

## Committed criterion tests

Commit `659dbe4` on `upload-deploy-record`: the `uploads record and kit` describe block with the `Test-Change` trailer. Intended red verified above (12 fail, 281 pass); the cleared-record test is green today and asserts the no-op path stays green.
