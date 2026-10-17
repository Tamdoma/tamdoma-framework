# Plan: upload-deploy-config

Debate off for this leaf (`debate: "no"`); synthesized directly from brief.md and design.md. The blocked-by leaf `upload-deploy-record` is landed in the worktree (head `84a74f1`): `worker.uploads` contracts, kit install, `UPLOAD_KIT_MISMATCH`/`UPLOAD_DECLARATION_MISSING`, and the byte checks already exist. This leaf adds render, bucket, proof and probe behavior only. `env: []`, no grants, no Missing lines: no human blockers.

## Implementation notes

- 2026-10-16 (implement refresh): base moved to `d6231cde`; `upload-scope-guards` landed `assertUploadScope` — join offers with upload declarations and emdash runtimes halt `UPLOAD_SCOPE_UNSUPPORTED` in `runPrep`/`runJoinPrep`/`runEmdashBringUp`, so a review-off candidate carrying `worker.uploads` is static create only. No join or emdash branch needs an upload gate; D7's joined-hub keep already holds. U5's Miniflare test and fixture were written and committed during `plan.synthesis` (rebased `ed25e327`), so that unit is already done and drops out of the waves below.

## Decisions

- D1 — Upload render is a post-render overlay in `deploy-core.ts`. `wranglerConfigFromProject` (currently `:711`) and `wranglerGoLiveConfigFromProject` (`:726`) keep the shared renderer call, then when `projectHasUploads(config)` add: `main: "upload-worker.mjs"`, `assets: { ...assets, binding: "ASSETS", run_worker_first: [uploadPath, downloadPrefix + "*"] }`, `r2_buckets: [{ binding: r2Binding, bucket_name: config.worker.uploads.bucket_name }]`, and `ratelimits: [{ name, namespace_id, simple: { limit, period } }]` from `kit/upload-settings.json` (`rateLimits.uploadIp`, `uploadSite`, `downloadIp`). Path and binding names come from the framework kit settings, the bucket name from `worker.uploads`. The kit JSON imports as a module like the schema JSONs already do, behind a local `UploadKitSettings` type. The `WranglerStaticAssetsConfig`/`WranglerGoLiveConfig` local types (`:97-98`) gain optional `main`, `r2_buckets`, `ratelimits` fields; the shared renderer `_shared/libraries/cf-workers-deploy/index.ts` is unchanged.
- D2 — Review renders stay plain: `wranglerReviewConfigFromProject` (`:736`) builds its base from `renderWorkersStaticAssetsConfig` inline (identical args to D1's first step), not from the upload-aware `wranglerConfigFromProject`. An upload site's review config is then byte-identical to a plain site's by construction.
- D3 — Review-off assertion: `staticReviewOffConfig` (`:2882`) branches on `projectHasUploads(config)`. Plain keeps `assertStaticReviewOffConfig` unchanged. Upload uses a new exported `assertStaticUploadReviewOffConfig` requiring `main === "upload-worker.mjs"`, `assets.binding === "ASSETS"`, `run_worker_first` exactly `[uploadPath, downloadPrefix + "*"]`, `r2_buckets` containing `{ binding: r2Binding, bucket_name }`, and the three `ratelimits` entries by binding name; any miss halts `REVIEW_MODE_ACTIVE` (the review-off assertion family code already registered). `static_config_proof` in `proveReviewOffDeployment` (`:2948`) becomes `{ main_absent: true, assets_binding_absent: true }` or `{ main, run_worker_first, r2_binding, ratelimit_bindings }` computed from settings. `ReviewOffEvidence` (`contracts.ts:585`) and `data/deploy-log.schema.json` (`:19-27`) gain the upload `static_config_proof` alternative; the plain branch is unchanged.
- D4 — Bucket and lifecycle ensure in `runBringUp` (`:2705`): after the kit byte checks and before the first `wrangler deploy`, when `projectHasUploads(config)`. `client.listR2Buckets()` is the presence check, then `wrangler r2 bucket create <bucket_name>` when absent (same shape as EmDash r2 allocation), then `ensureR2Rule(wrangler, "lifecycle", bucket, [`expire-${retentionDays}d`, "--expire-days", String(retentionDays), "--force"], parseLifecycleRules, { name: `expire-${retentionDays}d`, prefix: "(all prefixes)", days: retentionDays })` with `retentionDays` from the kit settings. Bucket-wide rules list with `prefix: (all prefixes)` (see `admin-emdash-fleet/test/setup.test.ts:99`), so the expected rule's prefix is that literal, not `""`. Dry-run records both invocations and skips list parse and halt, matching the `"{}"` dry-run stdout. `client` construction moves above the first deploy (it already exists at `:2739`). Halt code `UPLOAD_BUCKET_SETUP_FAILED` for wrangler call failures and absent-after-add.
- D5 — New deploy library `scripts/libraries/r2-lifecycle.ts` owns the labelled-rule machinery moved out of `admin-emdash-fleet/scripts/run-setup.ts` (`:34-62`): `LabelledRule`, `R2Rule` (today's `SetupRule`), `parseLabelled`, `enabledRules`, `parseLifecycleRules`, `parseLockRules`, plus a parameterized `ensureR2Rule(runner, kind, bucket, addTail, parse, expected, failureCode)` holding the list → add-if-absent → re-list → halt shape (run-setup's `ensureRule` `:66-88`) with the failure code passed in (`EMDASH_RESOURCE_CREATE_FAILED` for fleet, `UPLOAD_BUCKET_SETUP_FAILED` for uploads). `run-setup.ts` imports the helpers back, keeping its exported `SetupRule` name as an alias. `parseLockRules` moves too so `enabledRules`/`parseLabelled` stay in one module; fleet tests run unchanged.
- D6 — Go-live upload probe in `runGoLive` (`:3169`): only `projectHasUploads(config)` and only the confirmed non-dry-run path (the early return at `:3238` already covers unconfirmed/dry). Internal `probeUpload(origin)` (no new dependency seam; tests drive it through the global `fetch` stub like `checkLiveness`): POST `new URL(settings.uploadPath, origin)` with `Origin: origin`, `X-File-Name: <encoded probe name>`, `CF-Connecting-IP: 127.0.0.1` and a small `settings.types.dxf` body; require 2xx and a JSON `url` on the same origin under `downloadPrefix`; GET it and require 200 plus `content-disposition: attachment`, `x-content-type-options: nosniff`, `x-robots-tag: noindex`, `cache-control: private, no-store`. Any miss halts `UPLOAD_PROBE_FAILED`. Placement: after `turnReviewModeOff` returns (which already covers review-on's fresh review-off build + widget probe) and before the DNS-delete loop; then the same probe against `https://${config.worker.canonical_host}` after `verifyServedCsp` passes.
- D7 — New halt codes `UPLOAD_BUCKET_SETUP_FAILED` and `UPLOAD_PROBE_FAILED` appended to `HALT_CODES` and the `deploy-error.schema.json` enum. `REVIEW_MODE_ACTIVE` is reused for the review-off render assert; `UPLOAD_KIT_MISMATCH`/`UPLOAD_DECLARATION_MISSING` are already registered.
- D8 — Docs: `subroutines/phases/review-deploy.md` and the SKILL.md review surface (`:189` Purpose or `:273-275` invariants) gain the workers.dev-test-only note and the pre-go-live save-a-real-lead's-files instruction; `kit/quickref.md` gains the upload render/bucket/probe/halts line. No agent docs are affected.
- D9 — Criterion-5 Miniflare test lives in `test/upload-review-rejection.test.ts` with fixture `test/fixtures/upload-review-miniflare/` (`package.json` pinning `miniflare` + `bun.lock`, committed). The test copies `kit/lens-review-worker.mjs` + `integrations/lens/review-csp-contract.ts` into the fixture's worker dir at run time, `Bun.build`s it, boots Miniflare with `assets.directory` = fixture `dist/` + `run_worker_first: true`, and asserts POST `/_uploads` and GET `/_uploads/<key>` each reply non-2xx with no `url` in the body. Mirrors `dev-build-astro/test/emdash-kit/worker-response.test.ts`. It tests current Lens behavior, so it passes green at plan time; the design names it required coverage, so it stays.
- D10 — `runGoLive`'s `wranglerConfigPath` write at `:3290` is the committed domain-attach render; it and the temp `--config` file both come from `wranglerGoLiveConfigFromProject`, so the upload fields cover "go-live and domain-attach renders" in one place.

Open questions resolved: lifecycle rule name = `expire-${retentionDays}d` (`expire-30d` at today's settings, matching the charting probe). Probe file = `tamdoma-upload-probe.dxf` with `application/dxf` content. Origin header = the probe origin verbatim. Download header set = the four headers in D6. New library file = `r2-lifecycle.ts`.

## Read-first paths

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `:97-109` (config types), `:335-417` (upload declaration + projection), `:500-548` (kit checks), `:711-746` (renderers), `:2705-2830` (runBringUp), `:2861-2973` (review-off assert + proof), `:2974-2998` (turnReviewModeOff), `:3169-3348` (runGoLive).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/` `contracts.ts` (`:585` ReviewOffEvidence), `wrangler-runner.ts` (WranglerRunner), `cf-rest.ts` (`listR2Buckets` `:318`), `halt-codes.ts`, `repo-provision.ts` (commit/push deps).
- `.claude/skills/dev-cf-workers-deploy/data/` `deploy-log.schema.json` (`:19-27`), `deploy-error.schema.json` (`:9-72`), `project-deploy.schema.json` (`:46` uploads).
- `.claude/skills/dev-cf-workers-deploy/kit/` `upload-settings.json`, `upload-worker.mjs`, `lens-review-worker.mjs`.
- `.claude/skills/admin-emdash-fleet/scripts/run-setup.ts` `:34-142` (parser + ensureRule + runSetup shape to mirror).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `createFixture`/`fixturePaths` `:677-846`, `installLiveBringUpStubs` `:626`, `installUploadSpawnStub` `seedUploadedProject` `writeJoinFixture` `materializeJoinRepo` `installJoinFetch` `:8563-8934` describe block, go-live helpers `prepareConfirmedGoLiveConfig`/`createRollbackClient`/`readinessDependencies`/`installWranglerDeploySuccess` `:460-560`, `:3050-3160` review-off + config-declared tests.
- `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` + `site/` fixture (Miniflare boot pattern); `_shared/libraries/fixture-install/index.mjs`.
- `issues/chart/form-uploads/forks/` `deploy-shape.md`, `storage-abuse.md`, `review-composition.md`, `emdash-scope.md` Taken sections.

## Interfaces needed

```ts
// deploy-core.ts locals
type UploadKitSettings = {
  uploadPath: string; downloadPrefix: string; r2Binding: string;
  rateLimits: Record<"uploadIp" | "uploadSite" | "downloadIp",
    { binding: string; namespaceId: string; limit: number; period: number }>;
  types: Record<string, string>; maxFileBytes: number; maxFiles: number; retentionDays: number;
};
type WranglerUploadFields = {
  main?: string;
  r2_buckets?: Array<{ binding: string; bucket_name: string }>;
  ratelimits?: Array<{ name: string; namespace_id: string; simple: { limit: number; period: number } }>;
};
// WranglerStaticAssetsConfig & WranglerGoLiveConfig extend with WranglerUploadFields;
// candidate type WranglerStaticReviewOffCandidate gains the same optional fields.

export const assertStaticUploadReviewOffConfig = (candidate: WranglerStaticReviewOffCandidate) => void; // REVIEW_MODE_ACTIVE on miss

// libraries/r2-lifecycle.ts
export type LabelledRule = { name: string; enabled: boolean; prefix: string; detail: string };
export type R2Rule = { name: string; prefix: string; days: number };
export const parseLabelled = (stdout: string, detailLabel: "condition" | "action") => LabelledRule[];
export const enabledRules = (rules: LabelledRule[], daysPattern: RegExp) => R2Rule[];
export const parseLockRules = (stdout: string) => R2Rule[];
export const parseLifecycleRules = (stdout: string) => R2Rule[];
export const ensureR2Rule = async (
  runner: WranglerRunner,
  kind: "lock" | "lifecycle",
  bucket: string,
  addTail: string[],
  parse: (stdout: string) => R2Rule[],
  expected: R2Rule,
  failureCode: HaltCode,
): Promise<R2Rule>;

```

## File/criterion checklist (waves)

Wave 1 (parallel, disjoint paths, no shared resources):

- U1 — Render + review-off proof (DC1, DC2):
  - `scripts/deploy-core.ts`: D1 renderers, D2 review base, D3 assert/proof variant.
  - `scripts/libraries/contracts.ts`: `static_config_proof` union.
  - `data/deploy-log.schema.json`: upload `static_config_proof` alternative.
  - `test/deploy-core.test.ts`: new `describe("upload deploy renders and review-off proof")` cases (planned-test table below).
- U2 — R2 rule library (part of DC3):
  - `scripts/libraries/r2-lifecycle.ts` (new).
  - `../admin-emdash-fleet/scripts/run-setup.ts`: import-back, keep `SetupRule` alias.
  - `../admin-emdash-fleet/test/setup.test.ts`: no edit; must stay green.

Wave 2 (after U1+U2 land; U4 needs `ensureR2Rule` and the deploy-core render surface; U5/U6 disjoint):

- U4 — Bucket ensure + go-live probe (DC3, DC4, DC6):
  - `scripts/deploy-core.ts`: D4 ensure before first deploy (client moved up), D6 `probeUpload`. 
  - `scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json`: D7 codes.
  - `test/deploy-core.test.ts`: bring-up bucket/lifecycle cases, go-live probe cases, join case.
  - `test/deploy-core.test.ts` helper `installLiveBringUpStubs`: add `/r2/buckets` handling via an options arg (existing callers unchanged).
- U5 — Miniflare Lens rejection (DC5):
  - `test/upload-review-rejection.test.ts` (new), `test/fixtures/upload-review-miniflare/` (new: `package.json`, `bun.lock`, `dist/` pages).
- U6 — Docs:
  - `subroutines/phases/review-deploy.md`, `SKILL.md`, `kit/quickref.md` per D8.

## Planned tests (committed before product code)

In `test/deploy-core.test.ts`:

- `prep emits the upload render for a recorded worker.uploads` — after `seedUploadedProject`, assert committed `wrangler.jsonc`: `main`, `assets.binding`, `run_worker_first` exactly `["/_uploads", "/_uploads/*"]`, `r2_buckets` `[{binding:"UPLOADS", bucket_name:"fixture-site-uploads"}]`, three `ratelimits` entries with bindings `UPLOAD_IP_LIMIT`/`UPLOAD_SITE_LIMIT`/`DOWNLOAD_IP_LIMIT`. (DC1)
- `review render of an upload site is byte-identical to a plain site's` — `wranglerReviewConfigFromProject` output for the same `ProjectDeployConfig` with and without `worker.uploads` deep-equals, and equals a committed plain review snapshot shape `{name, compatibility_date, main, assets:{binding, run_worker_first:true, directory, not_found_handling}}`. (DC1)
- `upload go-live committed wrangler.jsonc carries upload fields beside routes and workers_dev` — `runGoLive` config_declared success on an upload site; assert routes, `workers_dev`, and all upload fields. (DC1)
- `review-off of an upload site writes upload fields and emits the upload static_config_proof` — `runGoLive` with `review.mode: "on"`, fake build + widget probe + `uploadProbe`; assert committed `wrangler.jsonc` upload fields and `workers-review-off.json` `static_config_proof` equals `{main:"upload-worker.mjs", run_worker_first:[...], r2_binding:"UPLOADS", ratelimit_bindings:[...3]}`, schema-valid. (DC2)
- `assertStaticUploadReviewOffConfig halts REVIEW_MODE_ACTIVE when an upload field is missing` — table over a valid upload candidate with one field dropped (`main`, `assets.binding`, `run_worker_first`, `r2_buckets`, `ratelimits`); the intact candidate resolves. (DC2 negative)
- `bring_up creates the upload bucket and lifecycle rule before the first deploy` — upload fixture, `/r2/buckets` empty, lifecycle list answers empty→rule-present; assert spawned order `[r2 bucket create, r2 bucket lifecycle add <bucket> expire-30d --expire-days 30 --force]` before `wrangler deploy`, rule `Expire objects after 30 days`. (DC3)
- `bring_up skips create and add when bucket and rule already exist` — bucket listed, lifecycle list answers rule-present both times; assert no create/add invocation, deploy runs. (DC3)
- `bring_up halts UPLOAD_BUCKET_SETUP_FAILED when the re-list still lacks the rule` — lifecycle list always empty; assert code, and `wrangler deploy` never spawned. (DC3)
- `dry-run bring_up records bucket create and lifecycle add invocations and does not halt` — dry-run handoff, kit committed; assert `wrangler_invocations` contain `r2 bucket create` and `r2 bucket lifecycle add`, evidence `dry_run: true`. (DC3)
- `go_live runs the upload probe before the first DNS mutation and probes a production-issued link after attach` — upload site, `api_preserved`, `review` absent, occupied record; request/event order shows POST+GET on `workers_dev_url` before `deleteDnsRecord`, then POST+GET on `https://www.example.test` after `attachCustomDomain`/CSP. (DC4)
- `go_live upload probe runs after the review-off build and widget probe when review was on` — `review.mode: "on"` variant; assert order `trigger-build`, widget probe, upload POST, DNS delete. (DC4)
- `go_live halts UPLOAD_PROBE_FAILED on a failed upload POST without touching DNS` — fetch stub answers the POST 500; assert code, `deleteDnsRecord`/`attachCustomDomain` never ran. (DC4)
- `go_live halts UPLOAD_PROBE_FAILED on a bad download reply` — POST answers 200 `{url}`, GET answers 200 without the required headers; assert code and no DNS mutation. (DC4)
- `join bring_up of a plain offer leaves the hub's committed upload wrangler.jsonc fields` — `materializeJoinRepo` + `writeJoinFixture` + `worker.uploads` + committed kit files + committed upload `wrangler.jsonc`; run join prep then bring_up; assert the file still parses with `main`, path array, `r2_buckets`, `ratelimits`. (DC6)

In `test/upload-review-rejection.test.ts` (new file):

- `Lens review config answers upload POST and download GET non-2xx with no url` — Miniflare per D9. (DC5)

## Criterion → observation map

- DC1 render coverage: render functions are pure writes; the observation is the committed/emitted `wrangler.jsonc` bytes and `wranglerReviewConfigFromProject` deep-equality — catches a dropped binding or leaked upload field before any deploy. Commands: `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern "upload render|upload wrangler|upload site is byte-identical"`. Size: seconds. Rerun trigger: any deploy-core render or kit-settings change. Plain-site regression stays on existing tests (`review render`, go-live `run_worker_first` absence assertions).
- DC2 review-off proof: observation is the `assertStaticUploadReviewOffConfig` table and the emitted `workers-review-off.json` `static_config_proof` validated against `deploy-log.schema.json` — catches a missing binding in the review-off config. Command: same file, `--test-name-pattern "review-off|assertStaticUploadReviewOffConfig"`. Size: seconds. Rerun: review-off or schema change.
- DC3 bucket/lifecycle: observation is fake-wrangler invocation order, rule days vs kit settings, the absent-after-add halt code, and dry-run recorded invocations — catches skipped create, wrong retention, and dry-run parse-halt. Command: `--test-name-pattern "upload bucket|lifecycle"`. Fleet parity: `bun test ./.claude/skills/admin-emdash-fleet/test/` (existing `test:emdash-fleet` suite, unchanged files). Size: seconds. Rerun: bring-up or r2-lifecycle change.
- DC4 go-live probe: observation is event ordering (probe before `deleteDnsRecord`, after widget probe when review on), halt codes on POST/GET failure, and the post-attach canonical probe — catches DNS mutation on a dead upload path. Command: `--test-name-pattern "upload probe"`. Size: seconds. Rerun: go-live change.
- DC5 Lens rejection: observation is live Miniflare responses through the real bundled wrapper — catches review-mode upload leakage. Command: `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts`. Size: minutes (fixture install). Rerun: wrapper, contract, or miniflare pin change.
- DC6 join: observation is the committed `wrangler.jsonc` parsed after `runPrep`+`runBringUp` join — catches join rewrites clobbering upload fields. Command: `--test-name-pattern "hub's committed upload"`. Size: seconds. Rerun: join path change.

No done-criterion needs `merge_checks` or a whole-suite run beyond the suite lines already named in the brief (`test:emdash-fleet` for DC3's fleet clause). No new proof machinery: all proof commands are `bun test` against the repo suites and the existing fixture-install helper.

## Plan-run evidence

All runs under `implementation/` check logs. Final combined run: `akrogon run-check --name upload-deploy-config-tests` → `check upload-deploy-config-tests: 1`, log `check-upload-deploy-config-tests-1792108520979-2026734.log` — 12 fail / 5 pass, every failure on the missing behavior (no upload fields rendered, no bucket/lifecycle invocations, no probe, no `UPLOAD_*` halt, `assertStaticUploadReviewOffConfig` absent).

Green at plan time by design (guards, still required coverage): `review render ... byte-identical` (today's render ignores uploads — keeps holding), `bring_up skips create and add` (holds vacuously now, pins no-create/no-add post-implementation), `join bring_up ... keeps wrangler.jsonc` (join writes no config by design), both Miniflare cases (current Lens/ASSETS behavior; design names them required).

Red at plan time: `prep emits the upload render`, `go-live committed wrangler.jsonc carries upload fields`, `review-off ... upload static_config_proof`, `assertStaticUploadReviewOffConfig` table, `bring_up creates ... before the first deploy`, `bring_up halts UPLOAD_BUCKET_SETUP_FAILED`, `dry-run bring_up records ... invocations`, `go_live runs the upload probe ... (never)` and `(off)`, `go_live ... after the review-off build and widget probe`, `go_live halts UPLOAD_PROBE_FAILED` POST and download-header variants.

Schema/type notes for implementation: `ReviewOffEvidence.static_config_proof` union member shape `{ main: string; run_worker_first: string[]; r2_binding: string; ratelimit_bindings: string[] }`; schema alternative uses `string`/`string[]` (values stay settings-computed, not schema-pinned). Dry-run `listR2Buckets` returns `[]` so the create fires unconditionally.
